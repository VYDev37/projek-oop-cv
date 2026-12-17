"""
Module: api.py
Deskripsi: FastAPI backend layer yang membungkus seluruh modul Python OOP
           (pipeline, database, vision_client, gemini_client, photo_collection)
           untuk dikonsumsi oleh dashboard React TS + Tailwind CSS v4.
"""

from __future__ import annotations

import asyncio
import base64
import io
import json
import logging
import time
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional
from uuid import uuid4

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image
from pydantic import BaseModel, Field

from config import (
    ANNOTATED_DIR,
    COUNTING_LINE_Y_RATIO,
    EVIDENCE_DIR,
    EXPORTS_DIR,
    SAMPLES_DIR,
)
from database import db_manager
from gemini_client import gemini_client
from photo_collection import (
    CollectionCSVExporter,
    ContentModerator,
    PhotoCollection,
)
from pipeline import ViolationAlert, pipeline
from vision_client import (
    GeminiVisionClient,
    ImageAnalysisService,
    MockVisionClient,
    PhotoAnalysisResult,
    VisionClient,
    YOLOv8VisionClient,
)

logger = logging.getLogger(__name__)


class AppState:
    """Kontainer state aplikasi in-memory untuk sesi FastAPI."""

    def __init__(self) -> None:
        self.collection = PhotoCollection()
        self.moderator = ContentModerator()
        self.exporter = CollectionCSVExporter()
        self.service = ImageAnalysisService(strategy=YOLOv8VisionClient())
        self.vision_strategy: Literal["yolov8", "gemini", "mock"] = "yolov8"
        self.line_ratio: float = float(COUNTING_LINE_Y_RATIO)
        self.uploaded_videos: Dict[str, Path] = {}
        self.last_fps: float = 0.0


state = AppState()

app = FastAPI(
    title="ETLE Command Center API",
    description="Backend API untuk Sistem Cerdas Pemantauan Lalu Lintas & Keselamatan Pengendara",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount direktori media statis
EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
ANNOTATED_DIR.mkdir(parents=True, exist_ok=True)
SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
EXPORTS_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/media/evidence", StaticFiles(directory=str(EVIDENCE_DIR)), name="media-evidence")
app.mount("/media/annotated", StaticFiles(directory=str(ANNOTATED_DIR)), name="media-annotated")
app.mount("/media/samples", StaticFiles(directory=str(SAMPLES_DIR)), name="media-samples")


def _to_media_url(path_str: Optional[str]) -> Optional[str]:
    """Mengonversi path file lokal ke URL /media/... jika berada di direktori yang di-mount."""
    if not path_str:
        return None
    try:
        target = Path(path_str).resolve()
        if not target.exists() or not target.is_file():
            return None

        mounts = [
            (EVIDENCE_DIR.resolve(), "/media/evidence"),
            (ANNOTATED_DIR.resolve(), "/media/annotated"),
            (SAMPLES_DIR.resolve(), "/media/samples"),
        ]
        for base_dir, prefix in mounts:
            try:
                rel = target.relative_to(base_dir)
                return f"{prefix}/{rel.as_posix()}"
            except ValueError:
                continue
        return None
    except Exception:
        return None


def _build_config_payload() -> Dict[str, Any]:
    """Menyusun payload konfigurasi sistem saat ini."""
    mod_report = state.moderator.generate_moderation_report(state.collection)
    return {
        "gemini_connected": bool(gemini_client.api_key),
        "gemini_model": gemini_client.model_name,
        "vision_strategy": state.vision_strategy,
        "active_strategy_class": state.service.strategy.__class__.__name__,
        "conf_threshold": round(float(pipeline.detector.conf_threshold), 2),
        "line_ratio": round(float(state.line_ratio), 2),
        "collection_count": len(state.collection),
        "safe_rate_percentage": mod_report["safe_rate_percentage"],
    }


def _serialize_alert(alert: ViolationAlert) -> Dict[str, Any]:
    """Mengonversi ViolationAlert dataclass ke dict JSON-serializable."""
    return {
        "id": alert.id,
        "timestamp": alert.timestamp,
        "track_id": alert.track_id,
        "vehicle_type": alert.vehicle_type,
        "license_plate": alert.license_plate,
        "violation_type": alert.violation_type,
        "severity": alert.severity,
        "helmet_status": alert.helmet_status,
        "recommended_action": alert.recommended_action,
        "officer_notes": alert.officer_notes,
        "rider_image_url": _to_media_url(alert.rider_image_path),
        "plate_image_url": _to_media_url(alert.plate_image_path),
    }


def _serialize_photo_result(photo: PhotoAnalysisResult) -> Dict[str, Any]:
    """Mengonversi PhotoAnalysisResult dengan tambahan URL media."""
    data = photo.model_dump()
    data["image_url"] = _to_media_url(photo.image_path)
    data["annotated_image_url"] = _to_media_url(photo.annotated_image_path)
    return data


def _serialize_inspection(item: Dict[str, Any]) -> Dict[str, Any]:
    """Membersihkan objek numpy dari kamus inspeksi agar JSON-serializable."""
    def _box_to_list(box: Any) -> Optional[List[int]]:
        if box is None:
            return None
        return [int(v) for v in box]

    return {
        "id": int(item.get("id", 0)),
        "track_id": int(item.get("track_id", 0)),
        "vehicle_type": str(item.get("vehicle_type", "")),
        "bbox": _box_to_list(item.get("bbox")),
        "plate_bbox": _box_to_list(item.get("plate_bbox")),
        "rider_bbox": _box_to_list(item.get("rider_bbox")),
        "license_plate": str(item.get("license_plate", "TIDAK_TERBACA")),
        "violation_detected": bool(item.get("violation_detected", False)),
        "violation_type": str(item.get("violation_type", "")),
        "severity": str(item.get("severity", "NONE")),
        "helmet_status": str(item.get("helmet_status", "TIDAK_DIKETAHUI")),
        "recommended_action": str(item.get("recommended_action", "")),
        "officer_notes": str(item.get("officer_notes", "")),
        "timestamp": str(item.get("timestamp", "")),
        "analysis_source": str(item.get("analysis_source", "ETLE Pipeline")),
        "rider_role_description": str(item.get("rider_role_description", "")),
        "violation_reasons": [str(r) for r in (item.get("violation_reasons") or [])],
        "is_simulated": bool(item.get("is_simulated", False)),
    }


class ConfigUpdateRequest(BaseModel):
    gemini_api_key: Optional[str] = None
    gemini_model: Optional[Literal["gemini-3.1-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"]] = None
    vision_strategy: Optional[Literal["yolov8", "gemini", "mock"]] = None
    conf_threshold: Optional[float] = Field(default=None, ge=0.1, le=0.9)
    line_ratio: Optional[float] = Field(default=None, ge=0.3, le=0.9)


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    return {
        "status": "ok",
        "strategy": state.service.strategy.__class__.__name__,
    }


@app.get("/api/config")
def get_config() -> Dict[str, Any]:
    return _build_config_payload()


@app.put("/api/config")
def update_config(payload: ConfigUpdateRequest) -> Dict[str, Any]:
    if payload.gemini_api_key is not None:
        gemini_client.api_key = payload.gemini_api_key.strip()
        if gemini_client.api_key:
            gemini_client._init_client()
        else:
            gemini_client.client = None

    if payload.gemini_model is not None:
        gemini_client.model_name = payload.gemini_model

    if payload.conf_threshold is not None:
        pipeline.detector.conf_threshold = float(payload.conf_threshold)

    if payload.line_ratio is not None:
        state.line_ratio = float(payload.line_ratio)

    if payload.vision_strategy is not None:
        state.vision_strategy = payload.vision_strategy
        new_strategy: VisionClient
        if payload.vision_strategy == "yolov8":
            new_strategy = YOLOv8VisionClient(conf_threshold=pipeline.detector.conf_threshold)
        elif payload.vision_strategy == "gemini":
            new_strategy = GeminiVisionClient(
                api_key=gemini_client.api_key,
                model_name=gemini_client.model_name,
            )
        else:
            new_strategy = MockVisionClient()

        try:
            state.service.set_strategy(new_strategy)
        except TypeError:
            state.service = ImageAnalysisService(strategy=new_strategy)
    elif state.vision_strategy == "gemini" and (
        payload.gemini_api_key is not None or payload.gemini_model is not None
    ):
        state.service.set_strategy(
            GeminiVisionClient(
                api_key=gemini_client.api_key,
                model_name=gemini_client.model_name,
            )
        )

    return _build_config_payload()


@app.post("/api/reset")
def reset_system() -> Dict[str, Any]:
    pipeline.detector.reset_counters()
    pipeline.recent_alerts.clear()
    state.collection.clear()
    state.last_fps = 0.0
    return {
        "status": "reset",
        "config": _build_config_payload(),
    }


@app.post("/api/inspect/image")
async def inspect_image(file: UploadFile = File(...)) -> Dict[str, Any]:
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Berkas gambar kosong.")

    try:
        pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        cv_img = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Gagal membaca gambar: {exc}") from exc

    ann_img, inspections, summary = pipeline.process_static_image(cv_img)

    ann_filename = f"inspect_{int(time.time() * 1000)}.jpg"
    ann_path = ANNOTATED_DIR / ann_filename
    if ann_img is not None and ann_img.size > 0:
        cv2.imwrite(str(ann_path), ann_img)
    annotated_image_url = _to_media_url(str(ann_path))

    oop_result_payload: Optional[Dict[str, Any]] = None
    oop_warning: Optional[str] = None
    try:
        oop_result = state.service.analyze_image(
            pil_img, image_name=file.filename or "upload.jpg"
        )
        state.collection.tambah(oop_result)
        oop_result_payload = _serialize_photo_result(oop_result)
    except Exception as exc:
        oop_warning = str(exc)

    return {
        "annotated_image_url": annotated_image_url,
        "inspections": [_serialize_inspection(item) for item in inspections],
        "summary": {
            "total_vehicles": int(summary.get("total_vehicles", 0)),
            "total_violations": int(summary.get("total_violations", 0)),
            "compliance_rate": float(summary.get("compliance_rate", 100.0)),
            "analysis_mode": str(summary.get("analysis_mode", "Computer Vision")),
            "scene_summary": str(summary.get("scene_summary", "")),
        },
        "oop_result": oop_result_payload,
        "oop_warning": oop_warning,
    }


@app.post("/api/stream/upload-video")
async def upload_video(file: UploadFile = File(...)) -> Dict[str, Any]:
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Berkas video kosong.")

    ext = Path(file.filename or "video.mp4").suffix or ".mp4"
    video_id = uuid4().hex[:10]
    dest_path = EVIDENCE_DIR / f"upload_{video_id}{ext}"
    dest_path.write_bytes(raw_bytes)
    state.uploaded_videos[video_id] = dest_path
    return {"video_id": video_id, "filename": file.filename or dest_path.name}


@app.get("/api/stream/video")
async def stream_video(
    source: Literal["demo", "uploaded"] = Query("demo"),
    video_id: Optional[str] = Query(None),
    line_ratio: Optional[float] = Query(None, ge=0.3, le=0.9),
) -> StreamingResponse:
    if source == "demo":
        target_path = SAMPLES_DIR / "sample_traffic.mp4"
        if not target_path.exists():
            raise HTTPException(status_code=404, detail="Sampel video demo tidak ditemukan.")
    else:
        if not video_id or video_id not in state.uploaded_videos:
            raise HTTPException(status_code=404, detail="Video unggahan tidak ditemukan.")
        target_path = state.uploaded_videos[video_id]
        if not target_path.exists():
            raise HTTPException(status_code=404, detail="Berkas video unggahan sudah tidak ada.")

    active_line_ratio = float(line_ratio if line_ratio is not None else state.line_ratio)

    async def frame_generator():
        cap = cv2.VideoCapture(str(target_path))
        if not cap.isOpened():
            cap.release()
            return

        fps_timer = time.time()
        frame_count = 0
        try:
            while cap.isOpened():
                ret, frame = cap.read()
                if not ret:
                    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                    continue

                annotated_frame, _, _ = pipeline.process_frame(
                    frame, line_ratio=active_line_ratio
                )
                frame_count += 1
                elapsed = time.time() - fps_timer
                if elapsed > 0:
                    state.last_fps = frame_count / elapsed

                ok, buffer = cv2.imencode(".jpg", annotated_frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
                if ok:
                    jpg_bytes = buffer.tobytes()
                    yield (
                        b"--frame\r\n"
                        b"Content-Type: image/jpeg\r\n\r\n" + jpg_bytes + b"\r\n"
                    )

                await asyncio.sleep(0.03)
        finally:
            cap.release()

    return StreamingResponse(
        frame_generator(),
        media_type="multipart/x-mixed-replace; boundary=frame",
    )


@app.post("/api/stream/frame")
async def process_webcam_frame(
    file: UploadFile = File(...),
    line_ratio: Optional[float] = Form(None),
) -> Dict[str, Any]:
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Frame gambar kosong.")

    np_arr = np.frombuffer(raw_bytes, np.uint8)
    frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(status_code=400, detail="Frame tidak valid.")

    active_line_ratio = float(line_ratio if line_ratio is not None else state.line_ratio)
    t0 = time.time()
    annotated_frame, alerts, _ = pipeline.process_frame(frame, line_ratio=active_line_ratio)
    dt = max(0.001, time.time() - t0)
    state.last_fps = min(60.0, 1.0 / dt)

    ok, buffer = cv2.imencode(".jpg", annotated_frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
    if not ok:
        raise HTTPException(status_code=500, detail="Gagal mengenkode frame teranotasi.")

    b64 = base64.b64encode(buffer.tobytes()).decode("ascii")
    return {
        "annotated_frame_data_url": f"data:image/jpeg;base64,{b64}",
        "alerts": [_serialize_alert(a) for a in alerts[:6]],
        "total_counted": int(pipeline.detector.total_counted),
        "fps": round(state.last_fps, 1),
    }


@app.get("/api/stream/alerts")
async def stream_alerts() -> StreamingResponse:
    async def event_generator():
        while True:
            payload = {
                "fps": round(state.last_fps, 1),
                "total_counted": int(pipeline.detector.total_counted),
                "alerts": [_serialize_alert(a) for a in pipeline.recent_alerts[:6]],
            }
            yield f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"
            await asyncio.sleep(1.0)

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@app.get("/api/violations")
def get_violations(limit: int = Query(100, ge=1, le=500)) -> Dict[str, Any]:
    df = db_manager.get_violations_dataframe(limit=limit)
    items: List[Dict[str, Any]] = []
    for _, row in df.iterrows():
        raw_val = row.get("gemini_safety_validation")
        parsed_json: Dict[str, Any] = {}
        if isinstance(raw_val, str) and raw_val.strip():
            try:
                parsed_json = json.loads(raw_val)
            except json.JSONDecodeError:
                parsed_json = {"raw": raw_val}
        elif isinstance(raw_val, dict):
            parsed_json = raw_val

        items.append(
            {
                "id": int(row["id"]),
                "timestamp": str(row["timestamp"]),
                "track_id": int(row["track_id"]) if row["track_id"] is not None else None,
                "vehicle_type": str(row["vehicle_type"]),
                "license_plate": str(row["license_plate"] or "TIDAK_TERBACA"),
                "violation_type": str(row["violation_type"]),
                "helmet_status": str(row["helmet_status"] or "TIDAK_DIKETAHUI"),
                "gemini_confidence": float(row["gemini_confidence"] or 0.0),
                "severity": str(row["severity"] or "MEDIUM"),
                "status_tilang": str(row["status_tilang"] or "PENDING_REVIEW"),
                "rider_image_url": _to_media_url(row.get("evidence_rider_path")),
                "plate_image_url": _to_media_url(row.get("evidence_plate_path")),
                "gemini_safety_validation": parsed_json,
            }
        )
    return {"items": items, "total": len(items)}


@app.get("/api/violations/export/csv")
def export_violations_csv() -> FileResponse:
    csv_path = db_manager.export_violations_to_csv()
    return FileResponse(
        path=str(csv_path),
        media_type="text/csv",
        filename=csv_path.name,
    )


@app.get("/api/violations/export/excel")
def export_violations_excel() -> FileResponse:
    xls_path = db_manager.export_violations_to_excel()
    return FileResponse(
        path=str(xls_path),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        filename=xls_path.name,
    )


@app.post("/api/documents/verify")
async def verify_document(
    source: Literal["sample_match", "sample_expired", "upload"] = Form("sample_match"),
    target_plate: str = Form("B 1234 ABC"),
    file: Optional[UploadFile] = File(None),
) -> Dict[str, Any]:
    doc_input: Any
    sample_url: Optional[str] = None

    if source == "sample_match":
        s_path = SAMPLES_DIR / "sample_stnk_cocok.jpg"
        if not s_path.exists():
            raise HTTPException(status_code=404, detail="Sampel STNK cocok tidak ditemukan.")
        doc_input = str(s_path)
        sample_url = _to_media_url(doc_input)
    elif source == "sample_expired":
        s_path = SAMPLES_DIR / "sample_stnk_expired.jpg"
        if not s_path.exists():
            raise HTTPException(status_code=404, detail="Sampel STNK kedaluwarsa tidak ditemukan.")
        doc_input = str(s_path)
        sample_url = _to_media_url(doc_input)
    else:
        if file is None:
            raise HTTPException(status_code=400, detail="Berkas dokumen wajib diunggah.")
        raw_bytes = await file.read()
        if not raw_bytes:
            raise HTTPException(status_code=400, detail="Berkas dokumen kosong.")
        try:
            doc_input = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Gagal membaca gambar dokumen: {exc}") from exc

    doc_res, match_status, row_id = pipeline.verify_document(
        doc_input, target_detected_plate=target_plate
    )
    return {
        "row_id": int(row_id),
        "match_status": str(match_status),
        "document": doc_res.model_dump(),
        "sample_image_url": sample_url,
    }


@app.get("/api/stats")
def get_stats() -> Dict[str, Any]:
    stats = db_manager.get_system_statistics()
    mod_report = state.moderator.generate_moderation_report(state.collection)
    return {
        "total_vehicles": int(stats["total_vehicles"]),
        "total_violations": int(stats["total_violations"]),
        "violations_by_type": {str(k): int(v) for k, v in stats["violations_by_type"].items()},
        "vehicles_by_type": {str(k): int(v) for k, v in stats["vehicles_by_type"].items()},
        "compliance_rate": float(stats["compliance_rate"]),
        "detector_total_counted": int(pipeline.detector.total_counted),
        "recent_alerts_count": len(pipeline.recent_alerts),
        "collection_count": len(state.collection),
        "moderation_report": mod_report,
    }


@app.get("/api/collection")
def get_collection(
    tag: Optional[str] = Query(None),
    kategori: Optional[str] = Query(None),
) -> Dict[str, Any]:
    if tag and tag.strip():
        photos = state.collection.cari_by_tag(tag)
    elif kategori and kategori != "Semua Kategori":
        photos = state.collection.filter_kategori(kategori)
    else:
        photos = [photo for photo in state.collection]

    popular = [{"tag": t, "count": c} for t, c in state.collection.get_popular_tags(top_n=8)]
    mod_report = state.moderator.generate_moderation_report(state.collection)

    return {
        "items": [_serialize_photo_result(p) for p in photos],
        "total": len(photos),
        "popular_tags": popular,
        "moderation_report": mod_report,
    }


@app.get("/api/collection/export/csv")
def export_collection_csv() -> FileResponse:
    if len(state.collection) == 0:
        raise HTTPException(status_code=400, detail="Koleksi masih kosong.")
    out_csv = EXPORTS_DIR / f"koleksi_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    exported = state.exporter.export_to_csv(state.collection, out_csv)
    return FileResponse(
        path=str(exported),
        media_type="text/csv",
        filename=Path(exported).name,
    )
