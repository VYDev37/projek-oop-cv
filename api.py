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
import ipaddress
import json
import logging
import os
import re
import socket
import threading
import time
from collections import OrderedDict, deque
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional, Set
from urllib.parse import urlparse
from uuid import uuid4

import cv2
import numpy as np
import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image
from pydantic import BaseModel, Field

from config import (
    ANNOTATED_DIR,
    BASE_DIR,
    COUNTING_LINE_Y_RATIO,
    DEFAULT_GPT4_MODEL,
    EVIDENCE_DIR,
    EXPORTS_DIR,
    OPENAI_API_KEY,
    SAMPLES_DIR,
    UPLOADS_DIR,
)
from dotenv import set_key
from chatbot_rag import ChatHistoryItem, ChatSource, TrafficChatbotService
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
    GPT4VisionClient,
    ImageAnalysisService,
    MockVisionClient,
    PhotoAnalysisResult,
    VisionAPIException,
    VisionClient,
    VisionClientFactory,
    YOLOv8VisionClient,
)

logger = logging.getLogger(__name__)
ENV_FILE_PATH = BASE_DIR / ".env"

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origin.strip()
]
MAX_IMAGE_UPLOAD_BYTES = int(float(os.getenv("MAX_IMAGE_UPLOAD_MB", "10")) * 1024 * 1024)
MAX_VIDEO_UPLOAD_BYTES = int(float(os.getenv("MAX_VIDEO_UPLOAD_MB", "100")) * 1024 * 1024)
MAX_RETAINED_VIDEOS = max(1, int(os.getenv("MAX_RETAINED_VIDEOS", "5")))
MAX_REGISTERED_STREAMS = 10
ALLOW_PRIVATE_STREAM_URLS = os.getenv("ALLOW_PRIVATE_STREAM_URLS", "false").lower() == "true"
ALLOWED_STREAM_SCHEMES: Set[str] = {"rtsp", "rtsps", "http", "https"}
MAX_BATCH_FILES = 20
CHAT_RATE_LIMIT_MAX = 20
CHAT_RATE_LIMIT_WINDOW_SEC = 60.0
ALLOWED_IMAGE_EXTS: Set[str] = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
ALLOWED_VIDEO_EXTS: Set[str] = {".mp4", ".avi", ".mov", ".mkv", ".webm"}


class AppState:
    """Kontainer state aplikasi in-memory untuk sesi FastAPI."""

    def __init__(self) -> None:
        self.collection = PhotoCollection()
        self.moderator = ContentModerator()
        self.exporter = CollectionCSVExporter()
        self.service = ImageAnalysisService(strategy=YOLOv8VisionClient())
        self.chatbot = TrafficChatbotService()
        self.vision_strategy: Literal["yolov8", "gemini", "gpt4", "mock"] = "yolov8"
        self.openai_api_key: str = OPENAI_API_KEY
        self.line_ratio: float = float(COUNTING_LINE_Y_RATIO)
        self.uploaded_videos: "OrderedDict[str, Path]" = OrderedDict()
        self.registered_streams: "OrderedDict[str, str]" = OrderedDict()
        self.batch_uploads: List[Path] = []
        self.last_fps: float = 0.0
        self.stream_paused: bool = False
        self.last_raw_frame: Optional[np.ndarray] = None
        self.inference_lock = threading.Lock()
        self.collection_lock = threading.Lock()
        self.videos_lock = threading.Lock()
        self.streams_lock = threading.Lock()
        self.frame_lock = threading.Lock()
        self.chat_rate_lock = threading.Lock()
        self.chat_rate_buckets: Dict[str, deque] = {}


state = AppState()

app = FastAPI(
    title="ETLE Command Center API",
    description="Backend API untuk Sistem Cerdas Pemantauan Lalu Lintas & Keselamatan Pengendara",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# Mount direktori media statis
EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
ANNOTATED_DIR.mkdir(parents=True, exist_ok=True)
SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
EXPORTS_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/media/evidence", StaticFiles(directory=str(EVIDENCE_DIR)), name="media-evidence")
app.mount("/media/annotated", StaticFiles(directory=str(ANNOTATED_DIR)), name="media-annotated")
app.mount("/media/samples", StaticFiles(directory=str(SAMPLES_DIR)), name="media-samples")
app.mount("/media/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="media-uploads")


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
            (UPLOADS_DIR.resolve(), "/media/uploads"),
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


def _safe_int(val: Any, default: Optional[int] = None) -> Optional[int]:
    if val is None or pd.isna(val):
        return default
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


def _safe_float(val: Any, default: float = 0.0) -> float:
    if val is None or pd.isna(val):
        return default
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


def _safe_str(val: Any, default: str = "") -> str:
    if val is None or pd.isna(val):
        return default
    return str(val)


def _validate_upload(
    raw_bytes: bytes,
    filename: Optional[str],
    *,
    max_bytes: int,
    allowed_exts: Set[str],
    allowed_mime_prefix: str,
    content_type: Optional[str],
    label: str,
) -> str:
    if not raw_bytes:
        raise HTTPException(status_code=400, detail=f"Berkas {label} kosong.")
    if len(raw_bytes) > max_bytes:
        max_mb = max(1, round(max_bytes / (1024 * 1024)))
        raise HTTPException(
            status_code=413,
            detail=f"Ukuran berkas {label} melebihi batas maksimal ({max_mb} MB).",
        )
    ext = Path(filename or "").suffix.lower()
    mime = (content_type or "").lower()
    if ext and ext not in allowed_exts and not mime.startswith(allowed_mime_prefix):
        raise HTTPException(status_code=400, detail=f"Format berkas {label} tidak didukung.")
    return ext


def _create_vision_client(
    strategy_key: Literal["yolov8", "gemini", "gpt4", "mock"]
) -> VisionClient:
    if strategy_key == "yolov8":
        return VisionClientFactory.create(
            "yolo", conf_threshold=pipeline.detector.conf_threshold
        )
    if strategy_key == "gemini":
        return VisionClientFactory.create(
            "gemini",
            api_key=gemini_client.api_key,
            model_name=gemini_client.model_name,
        )
    if strategy_key == "gpt4":
        return VisionClientFactory.create("gpt4", api_key=state.openai_api_key)
    return VisionClientFactory.create("mock")


def _mask_api_key(value: str) -> str:
    """Mengembalikan preview API key yang disamarkan (misal AIza••••x9Qw)."""
    cleaned = value.strip()
    if not cleaned:
        return ""
    if len(cleaned) <= 8:
        return "••••"
    return f"{cleaned[:4]}••••{cleaned[-4:]}"


def _persist_env_value(key_name: str, value: str) -> None:
    """Menyimpan konfigurasi ke file .env agar persisten saat reload/restart."""
    if "\r" in value or "\n" in value:
        raise HTTPException(
            status_code=400,
            detail="Nilai konfigurasi tidak boleh mengandung karakter baris baru.",
        )
    try:
        ENV_FILE_PATH.parent.mkdir(parents=True, exist_ok=True)
        if not ENV_FILE_PATH.exists():
            ENV_FILE_PATH.touch()
        set_key(str(ENV_FILE_PATH), key_name, value, quote_mode="never")
    except Exception as exc:
        logger.warning("Gagal menyimpan %s ke .env: %s", key_name, exc)


def _enforce_chat_rate_limit(client_ip: str) -> None:
    """Membatasi jumlah permintaan chat per IP menggunakan sliding window 60 detik."""
    now = time.monotonic()
    with state.chat_rate_lock:
        bucket = state.chat_rate_buckets.setdefault(client_ip, deque())
        while bucket and (now - bucket[0]) > CHAT_RATE_LIMIT_WINDOW_SEC:
            bucket.popleft()
        if len(bucket) >= CHAT_RATE_LIMIT_MAX:
            raise HTTPException(
                status_code=429,
                detail="Terlalu banyak permintaan chat. Coba lagi sebentar lagi.",
            )
        bucket.append(now)


def _build_config_payload() -> Dict[str, Any]:
    """Menyusun payload konfigurasi sistem saat ini."""
    with state.collection_lock:
        mod_report = state.moderator.generate_moderation_report(state.collection)
        collection_count = len(state.collection)
    return {
        "gemini_connected": bool(gemini_client.api_key),
        "openai_connected": bool(state.openai_api_key),
        "gemini_key_preview": _mask_api_key(gemini_client.api_key or ""),
        "openai_key_preview": _mask_api_key(state.openai_api_key or ""),
        "gemini_model": gemini_client.model_name,
        "vision_strategy": state.vision_strategy,
        "active_strategy_class": state.service.strategy.__class__.__name__,
        "conf_threshold": round(float(pipeline.detector.conf_threshold), 2),
        "line_ratio": round(float(state.line_ratio), 2),
        "collection_count": collection_count,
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
    openai_api_key: Optional[str] = None
    gemini_model: Optional[Literal["gemini-3.1-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"]] = None
    vision_strategy: Optional[Literal["yolov8", "gemini", "gpt4", "mock"]] = None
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
    with state.inference_lock:
        if payload.gemini_api_key is not None:
            gemini_client.api_key = payload.gemini_api_key.strip()
            if gemini_client.api_key:
                gemini_client._init_client()
            else:
                gemini_client.client = None
            _persist_env_value("GEMINI_API_KEY", gemini_client.api_key)

        if payload.openai_api_key is not None:
            state.openai_api_key = payload.openai_api_key.strip()
            _persist_env_value("OPENAI_API_KEY", state.openai_api_key)

        if payload.gemini_model is not None:
            gemini_client.model_name = payload.gemini_model
            _persist_env_value("GEMINI_MODEL", gemini_client.model_name)

        if payload.conf_threshold is not None:
            pipeline.detector.conf_threshold = float(payload.conf_threshold)
            if isinstance(state.service.strategy, YOLOv8VisionClient):
                state.service.strategy.conf_threshold = float(payload.conf_threshold)

        if payload.line_ratio is not None:
            state.line_ratio = float(payload.line_ratio)

        if payload.vision_strategy is not None:
            state.vision_strategy = payload.vision_strategy
            new_strategy = _create_vision_client(payload.vision_strategy)

            try:
                state.service.set_strategy(new_strategy)
            except TypeError:
                state.service = ImageAnalysisService(strategy=new_strategy)
        elif state.vision_strategy == "gemini" and (
            payload.gemini_api_key is not None or payload.gemini_model is not None
        ):
            state.service.set_strategy(_create_vision_client("gemini"))
        elif state.vision_strategy == "gpt4" and payload.openai_api_key is not None:
            state.service.set_strategy(_create_vision_client("gpt4"))

    return _build_config_payload()


@app.post("/api/reset")
def reset_system() -> Dict[str, Any]:
    with state.inference_lock:
        pipeline.detector.reset_counters()
        pipeline.recent_alerts.clear()
        state.last_fps = 0.0
        state.stream_paused = False
    with state.frame_lock:
        state.last_raw_frame = None
    with state.streams_lock:
        state.registered_streams.clear()
    with state.collection_lock:
        state.collection.clear()
    with state.videos_lock:
        for vid_path in state.uploaded_videos.values():
            vid_path.unlink(missing_ok=True)
        state.uploaded_videos.clear()
        for batch_path in state.batch_uploads:
            batch_path.unlink(missing_ok=True)
        state.batch_uploads.clear()
    return {
        "status": "reset",
        "config": _build_config_payload(),
    }


def _run_static_inspection(raw_bytes: bytes, filename: str) -> Dict[str, Any]:
    try:
        pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        cv_img = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)
    except Exception as exc:
        raise ValueError(f"Gagal membaca gambar: {exc}") from exc

    oop_result: Optional[PhotoAnalysisResult] = None
    oop_warning: Optional[str] = None
    with state.inference_lock:
        ann_img, inspections, summary = pipeline.process_static_image(cv_img)

        ann_filename = f"inspect_{int(time.time() * 1000)}.jpg"
        ann_path = ANNOTATED_DIR / ann_filename
        if ann_img is not None and ann_img.size > 0:
            cv2.imwrite(str(ann_path), ann_img)
        annotated_image_url = _to_media_url(str(ann_path))

        try:
            oop_result = state.service.analyze_image(pil_img, image_name=filename)
        except Exception as exc:
            oop_warning = str(exc)

    oop_result_payload: Optional[Dict[str, Any]] = None
    if oop_result is not None:
        with state.collection_lock:
            state.collection.tambah(oop_result)
        oop_result_payload = _serialize_photo_result(oop_result)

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


@app.post("/api/inspect/image")
async def inspect_image(file: UploadFile = File(...)) -> Dict[str, Any]:
    raw_bytes = await file.read()
    _validate_upload(
        raw_bytes,
        file.filename,
        max_bytes=MAX_IMAGE_UPLOAD_BYTES,
        allowed_exts=ALLOWED_IMAGE_EXTS,
        allowed_mime_prefix="image/",
        content_type=file.content_type,
        label="gambar",
    )

    try:
        return await asyncio.to_thread(
            _run_static_inspection, raw_bytes, file.filename or "upload.jpg"
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


def _run_batch_analysis(raw_inputs: List[Any]) -> Dict[str, Any]:
    temp_collection = PhotoCollection()
    with state.inference_lock:
        results = temp_collection.batch_analyze(raw_inputs, client=state.service.strategy)
        strategy_class = state.service.strategy.__class__.__name__

    with state.collection_lock:
        for res in results:
            state.collection.tambah(res)
        mod_report = state.moderator.generate_moderation_report(state.collection)

    return {
        "processed_count": len(results),
        "requested_count": len(raw_inputs),
        "strategy_class": strategy_class,
        "items": [_serialize_photo_result(r) for r in results],
        "moderation_report": mod_report,
    }


@app.post("/api/inspect/batch")
async def inspect_batch(
    use_samples: bool = Form(False),
    files: Optional[List[UploadFile]] = File(default=None),
) -> Dict[str, Any]:
    raw_inputs: List[Any] = []
    if use_samples:
        sample_paths = sorted(
            list(SAMPLES_DIR.glob("*.jpg"))
            + list(SAMPLES_DIR.glob("*.jpeg"))
            + list(SAMPLES_DIR.glob("*.png"))
        )[:MAX_BATCH_FILES]
        if not sample_paths:
            raise HTTPException(status_code=404, detail="Tidak ada berkas sampel gambar di data/samples.")
        raw_inputs = sample_paths
    else:
        if not files:
            raise HTTPException(status_code=400, detail="Minimal 1 berkas gambar harus diunggah.")
        if len(files) > MAX_BATCH_FILES:
            raise HTTPException(
                status_code=400,
                detail=f"Maksimal {MAX_BATCH_FILES} gambar per batch.",
            )
        UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
        for upload in files:
            raw_bytes = await upload.read()
            ext = _validate_upload(
                raw_bytes,
                upload.filename,
                max_bytes=MAX_IMAGE_UPLOAD_BYTES,
                allowed_exts=ALLOWED_IMAGE_EXTS,
                allowed_mime_prefix="image/",
                content_type=upload.content_type,
                label=upload.filename or "gambar",
            ) or ".jpg"
            safe_stem = re.sub(r"[^a-zA-Z0-9_-]", "_", Path(upload.filename or "upload").stem)[:40] or "upload"
            dest_path = UPLOADS_DIR / f"batch_{uuid4().hex[:6]}_{safe_stem}{ext}"
            await asyncio.to_thread(dest_path.write_bytes, raw_bytes)
            with state.videos_lock:
                state.batch_uploads.append(dest_path)
            raw_inputs.append(dest_path)

    return await asyncio.to_thread(_run_batch_analysis, raw_inputs)


def _run_compare_providers(
    raw_bytes: bytes,
    filename: str,
    provider_a: Literal["yolov8", "gemini", "gpt4", "mock"],
    provider_b: Literal["yolov8", "gemini", "gpt4", "mock"],
) -> Dict[str, Any]:
    try:
        pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    except Exception as exc:
        raise ValueError(f"Gagal membaca gambar: {exc}") from exc

    with state.inference_lock:
        client_a = _create_vision_client(provider_a)
        client_b = _create_vision_client(provider_b)
        return state.service.compare_providers(
            pil_img, client_a, client_b, image_name=filename
        )


@app.post("/api/inspect/compare")
async def inspect_compare(
    file: UploadFile = File(...),
    provider_a: Literal["yolov8", "gemini", "gpt4", "mock"] = Form("gpt4"),
    provider_b: Literal["yolov8", "gemini", "gpt4", "mock"] = Form("mock"),
) -> Dict[str, Any]:
    raw_bytes = await file.read()
    _validate_upload(
        raw_bytes,
        file.filename,
        max_bytes=MAX_IMAGE_UPLOAD_BYTES,
        allowed_exts=ALLOWED_IMAGE_EXTS,
        allowed_mime_prefix="image/",
        content_type=file.content_type,
        label="gambar",
    )

    try:
        return await asyncio.to_thread(
            _run_compare_providers,
            raw_bytes,
            file.filename or "compare.jpg",
            provider_a,
            provider_b,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except VisionAPIException as exc:
        raise HTTPException(status_code=exc.status_code or 400, detail=str(exc)) from exc


@app.post("/api/stream/upload-video")
async def upload_video(file: UploadFile = File(...)) -> Dict[str, Any]:
    raw_bytes = await file.read()
    ext = _validate_upload(
        raw_bytes,
        file.filename,
        max_bytes=MAX_VIDEO_UPLOAD_BYTES,
        allowed_exts=ALLOWED_VIDEO_EXTS,
        allowed_mime_prefix="video/",
        content_type=file.content_type,
        label="video",
    ) or ".mp4"

    video_id = uuid4().hex[:10]
    dest_path = EVIDENCE_DIR / f"upload_{video_id}{ext}"
    await asyncio.to_thread(dest_path.write_bytes, raw_bytes)

    with state.videos_lock:
        state.uploaded_videos[video_id] = dest_path
        while len(state.uploaded_videos) > MAX_RETAINED_VIDEOS:
            _, old_path = state.uploaded_videos.popitem(last=False)
            old_path.unlink(missing_ok=True)

    return {"video_id": video_id, "filename": file.filename or dest_path.name}


def _mask_stream_url(raw_url: str) -> str:
    """Menyamarkan kredensial (jika ada) pada URL stream sebelum ditampilkan ke UI."""
    parsed = urlparse(raw_url)
    host = parsed.hostname or ""
    port_part = f":{parsed.port}" if parsed.port else ""
    auth_part = ""
    if parsed.username:
        auth_part = f"{parsed.username}:••••@" if parsed.password else f"{parsed.username}@"
    path_part = parsed.path or ""
    query_part = f"?{parsed.query}" if parsed.query else ""
    return f"{parsed.scheme}://{auth_part}{host}{port_part}{path_part}{query_part}"


def _validate_stream_url(raw_url: str) -> str:
    """Memvalidasi URL stream RTSP/HTTP(S) dengan proteksi anti-SSRF."""
    cleaned = raw_url.strip()
    if not cleaned or len(cleaned) > 500:
        raise HTTPException(status_code=400, detail="URL stream tidak valid (maks 500 karakter).")
    if any(ch in cleaned for ch in ("\r", "\n", " ", "\t")):
        raise HTTPException(status_code=400, detail="URL stream tidak boleh mengandung spasi atau baris baru.")

    parsed = urlparse(cleaned)
    if parsed.scheme.lower() not in ALLOWED_STREAM_SCHEMES or not parsed.hostname:
        raise HTTPException(
            status_code=400,
            detail="Skema URL harus rtsp://, rtsps://, http://, atau https:// dengan host yang valid.",
        )

    try:
        addr_infos = socket.getaddrinfo(parsed.hostname, None)
    except socket.gaierror as exc:
        raise HTTPException(status_code=400, detail="Hostname URL stream tidak dapat di-resolve.") from exc

    for info in addr_infos:
        ip_str = str(info[4][0]).split("%")[0]
        try:
            ip_obj = ipaddress.ip_address(ip_str)
        except ValueError:
            continue
        if (
            ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_multicast
            or ip_obj.is_unspecified
            or ip_obj.is_reserved
        ):
            raise HTTPException(
                status_code=400,
                detail="URL stream ke alamat lokal atau metadata tidak diizinkan.",
            )
        if ip_obj.is_private and not ALLOW_PRIVATE_STREAM_URLS:
            raise HTTPException(
                status_code=400,
                detail="URL stream ke jaringan privat tidak diizinkan (aktifkan ALLOW_PRIVATE_STREAM_URLS jika diperlukan).",
            )

    return cleaned


class RegisterStreamUrlRequest(BaseModel):
    url: str = Field(..., min_length=7, max_length=500)


class StreamControlRequest(BaseModel):
    action: Literal["pause", "resume"]


@app.post("/api/stream/register-url")
def register_stream_url(payload: RegisterStreamUrlRequest) -> Dict[str, Any]:
    clean_url = _validate_stream_url(payload.url)
    stream_id = uuid4().hex[:10]
    with state.streams_lock:
        state.registered_streams[stream_id] = clean_url
        while len(state.registered_streams) > MAX_REGISTERED_STREAMS:
            state.registered_streams.popitem(last=False)
    return {
        "stream_id": stream_id,
        "masked_url": _mask_stream_url(clean_url),
    }


@app.post("/api/stream/control")
def control_stream(payload: StreamControlRequest) -> Dict[str, Any]:
    state.stream_paused = payload.action == "pause"
    return {"stream_paused": state.stream_paused}


@app.post("/api/stream/snapshot-scan")
async def scan_stream_snapshot() -> Dict[str, Any]:
    with state.frame_lock:
        frame_copy = None if state.last_raw_frame is None else state.last_raw_frame.copy()

    if frame_copy is None:
        raise HTTPException(status_code=400, detail="Belum ada frame stream aktif untuk di-scan.")

    ok, buffer = cv2.imencode(".jpg", frame_copy, [cv2.IMWRITE_JPEG_QUALITY, 90])
    if not ok:
        raise HTTPException(status_code=500, detail="Gagal mengenkode frame snapshot.")

    raw_bytes = buffer.tobytes()
    filename = f"snapshot_{int(time.time() * 1000)}.jpg"
    try:
        return await asyncio.to_thread(_run_static_inspection, raw_bytes, filename)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


def _read_and_process_frame(
    cap: cv2.VideoCapture,
    line_ratio: float,
    *,
    is_live_url: bool = False,
) -> Optional[bytes]:
    ret, frame = cap.read()
    if not ret:
        if is_live_url:
            return b""
        cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
        ret, frame = cap.read()
        if not ret:
            return None

    with state.frame_lock:
        state.last_raw_frame = frame.copy()

    with state.inference_lock:
        annotated_frame, _, _ = pipeline.process_frame(frame, line_ratio=line_ratio)

    ok, buffer = cv2.imencode(".jpg", annotated_frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
    if not ok:
        return b""
    return buffer.tobytes()


@app.get("/api/stream/video")
async def stream_video(
    request: Request,
    source: Literal["demo", "uploaded", "url"] = Query("demo"),
    video_id: Optional[str] = Query(None),
    stream_id: Optional[str] = Query(None),
    line_ratio: Optional[float] = Query(None, ge=0.3, le=0.9),
) -> StreamingResponse:
    is_live_url = False
    if source == "demo":
        target_path = SAMPLES_DIR / "sample_traffic.mp4"
        if not target_path.exists():
            raise HTTPException(status_code=404, detail="Sampel video demo tidak ditemukan.")
        capture_target = str(target_path)
    elif source == "uploaded":
        with state.videos_lock:
            target_path = state.uploaded_videos.get(video_id) if video_id else None
        if target_path is None:
            raise HTTPException(status_code=404, detail="Video unggahan tidak ditemukan.")
        if not target_path.exists():
            raise HTTPException(status_code=404, detail="Berkas video unggahan sudah tidak ada.")
        capture_target = str(target_path)
    else:
        with state.streams_lock:
            url_target = state.registered_streams.get(stream_id) if stream_id else None
        if not url_target:
            raise HTTPException(status_code=404, detail="URL stream tidak ditemukan atau sudah kedaluwarsa.")
        capture_target = url_target
        is_live_url = True

    active_line_ratio = float(line_ratio if line_ratio is not None else state.line_ratio)
    state.stream_paused = False

    async def frame_generator():
        cap = await asyncio.to_thread(cv2.VideoCapture, capture_target)
        if not cap.isOpened():
            await asyncio.to_thread(cap.release)
            return

        fps_timer = time.time()
        frame_count = 0
        consecutive_empty = 0
        try:
            while cap.isOpened():
                if await request.is_disconnected():
                    break

                if state.stream_paused:
                    await asyncio.sleep(0.15)
                    continue

                jpg_bytes = await asyncio.to_thread(
                    _read_and_process_frame,
                    cap,
                    active_line_ratio,
                    is_live_url=is_live_url,
                )
                if jpg_bytes is None:
                    break
                if jpg_bytes == b"":
                    if is_live_url:
                        consecutive_empty += 1
                        if consecutive_empty >= 3:
                            break
                        await asyncio.sleep(0.15)
                    continue

                consecutive_empty = 0
                frame_count += 1
                elapsed = time.time() - fps_timer
                if elapsed > 0:
                    state.last_fps = frame_count / elapsed

                yield (
                    b"--frame\r\n"
                    b"Content-Type: image/jpeg\r\n\r\n" + jpg_bytes + b"\r\n"
                )

                await asyncio.sleep(0.03)
        finally:
            await asyncio.to_thread(cap.release)

    return StreamingResponse(
        frame_generator(),
        media_type="multipart/x-mixed-replace; boundary=frame",
    )


def _process_webcam_frame_sync(raw_bytes: bytes, line_ratio: float) -> Dict[str, Any]:
    np_arr = np.frombuffer(raw_bytes, np.uint8)
    frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError("Frame tidak valid.")

    with state.frame_lock:
        state.last_raw_frame = frame.copy()

    t0 = time.time()
    with state.inference_lock:
        annotated_frame, alerts, _ = pipeline.process_frame(frame, line_ratio=line_ratio)
        total_counted = int(pipeline.detector.total_counted)
        serialized_alerts = [_serialize_alert(a) for a in alerts[:6]]

    dt = max(0.001, time.time() - t0)
    state.last_fps = min(60.0, 1.0 / dt)

    ok, buffer = cv2.imencode(".jpg", annotated_frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
    if not ok:
        raise RuntimeError("Gagal mengenkode frame teranotasi.")

    b64 = base64.b64encode(buffer.tobytes()).decode("ascii")
    return {
        "annotated_frame_data_url": f"data:image/jpeg;base64,{b64}",
        "alerts": serialized_alerts,
        "total_counted": total_counted,
        "fps": round(state.last_fps, 1),
    }


@app.post("/api/stream/frame")
async def process_webcam_frame(
    file: UploadFile = File(...),
    line_ratio: Optional[float] = Form(None),
) -> Dict[str, Any]:
    raw_bytes = await file.read()
    _validate_upload(
        raw_bytes,
        file.filename,
        max_bytes=MAX_IMAGE_UPLOAD_BYTES,
        allowed_exts=ALLOWED_IMAGE_EXTS,
        allowed_mime_prefix="image/",
        content_type=file.content_type,
        label="frame",
    )

    active_line_ratio = float(line_ratio if line_ratio is not None else state.line_ratio)
    try:
        return await asyncio.to_thread(_process_webcam_frame_sync, raw_bytes, active_line_ratio)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/stream/alerts")
async def stream_alerts(request: Request) -> StreamingResponse:
    async def event_generator():
        while True:
            if await request.is_disconnected():
                break
            payload = {
                "fps": round(state.last_fps, 1),
                "total_counted": int(pipeline.detector.total_counted),
                "ai_queue_size": pipeline.get_active_task_count(),
                "stream_paused": state.stream_paused,
                "vehicle_counts": {str(k): int(v) for k, v in pipeline.detector.vehicle_counts.items()},
                "alerts": [_serialize_alert(a) for a in list(pipeline.recent_alerts)[:6]],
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
        if isinstance(raw_val, dict):
            parsed_json = raw_val
        elif raw_val is not None and not pd.isna(raw_val):
            raw_text = str(raw_val).strip()
            if raw_text:
                try:
                    parsed_json = json.loads(raw_text)
                except json.JSONDecodeError:
                    parsed_json = {"raw": raw_text}

        rider_path = row.get("evidence_rider_path")
        plate_path = row.get("evidence_plate_path")
        items.append(
            {
                "id": _safe_int(row.get("id"), 0),
                "timestamp": _safe_str(row.get("timestamp")),
                "track_id": _safe_int(row.get("track_id"), None),
                "vehicle_type": _safe_str(row.get("vehicle_type")),
                "license_plate": _safe_str(row.get("license_plate"), "TIDAK_TERBACA") or "TIDAK_TERBACA",
                "violation_type": _safe_str(row.get("violation_type")),
                "helmet_status": _safe_str(row.get("helmet_status"), "TIDAK_DIKETAHUI") or "TIDAK_DIKETAHUI",
                "gemini_confidence": _safe_float(row.get("gemini_confidence"), 0.0),
                "severity": _safe_str(row.get("severity"), "MEDIUM") or "MEDIUM",
                "status_tilang": _safe_str(row.get("status_tilang"), "PENDING_REVIEW") or "PENDING_REVIEW",
                "rider_image_url": _to_media_url(_safe_str(rider_path) or None),
                "plate_image_url": _to_media_url(_safe_str(plate_path) or None),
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
        _validate_upload(
            raw_bytes,
            file.filename,
            max_bytes=MAX_IMAGE_UPLOAD_BYTES,
            allowed_exts=ALLOWED_IMAGE_EXTS,
            allowed_mime_prefix="image/",
            content_type=file.content_type,
            label="dokumen",
        )
        try:
            doc_input = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Gagal membaca gambar dokumen: {exc}") from exc

    doc_res, match_status, row_id = await asyncio.to_thread(
        pipeline.verify_document, doc_input, target_plate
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
    with state.collection_lock:
        mod_report = state.moderator.generate_moderation_report(state.collection)
        collection_count = len(state.collection)
    return {
        "total_vehicles": int(stats["total_vehicles"]),
        "total_violations": int(stats["total_violations"]),
        "violations_by_type": {str(k): int(v) for k, v in stats["violations_by_type"].items()},
        "vehicles_by_type": {str(k): int(v) for k, v in stats["vehicles_by_type"].items()},
        "compliance_rate": float(stats["compliance_rate"]),
        "detector_total_counted": int(pipeline.detector.total_counted),
        "recent_alerts_count": len(pipeline.recent_alerts),
        "collection_count": collection_count,
        "moderation_report": mod_report,
    }


@app.get("/api/collection")
def get_collection(
    tag: Optional[str] = Query(None),
    kategori: Optional[str] = Query(None),
    safety: Literal["all", "safe", "unsafe"] = Query("all"),
) -> Dict[str, Any]:
    with state.collection_lock:
        if tag and tag.strip():
            photos = state.collection.cari_by_tag(tag)
        elif kategori and kategori != "Semua Kategori":
            photos = state.collection.filter_kategori(kategori)
        else:
            photos = [photo for photo in state.collection]

        if safety == "safe":
            photos = state.moderator.filter_safe_photos(photos)
        elif safety == "unsafe":
            photos = state.moderator.filter_unsafe_photos(photos)

        popular = [{"tag": t, "count": c} for t, c in state.collection.get_popular_tags(top_n=8)]
        mod_report = state.moderator.generate_moderation_report(state.collection)
        serialized_items = [_serialize_photo_result(p) for p in photos]

    return {
        "items": serialized_items,
        "total": len(serialized_items),
        "popular_tags": popular,
        "moderation_report": mod_report,
    }


@app.get("/api/collection/export/csv")
def export_collection_csv() -> FileResponse:
    with state.collection_lock:
        if len(state.collection) == 0:
            raise HTTPException(status_code=400, detail="Koleksi masih kosong.")
        out_csv = EXPORTS_DIR / f"koleksi_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
        exported = state.exporter.export_to_csv(state.collection, out_csv)
    return FileResponse(
        path=str(exported),
        media_type="text/csv",
        filename=Path(exported).name,
    )


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    history: List[ChatHistoryItem] = Field(default_factory=list, max_length=10)


class ChatResponse(BaseModel):
    reply: str
    provider: str
    model: str
    grounded_with_search: bool = False
    guardrail_blocked: bool = False
    sources: List[ChatSource] = Field(default_factory=list)
    context_used: List[str] = Field(default_factory=list)
    notice: Optional[str] = None


@app.post("/api/chat", response_model=ChatResponse)
def chat_with_assistant(payload: ChatRequest, request: Request) -> ChatResponse:
    client_ip = request.client.host if request.client else "unknown"
    _enforce_chat_rate_limit(client_ip)

    cleaned_message = payload.message.strip()
    if not cleaned_message:
        raise HTTPException(status_code=400, detail="Pertanyaan tidak boleh kosong.")

    # Snapshot kredensial & koleksi secara singkat tanpa menahan inference_lock saat memanggil LLM
    gemini_key = gemini_client.api_key or ""
    gemini_model = gemini_client.model_name
    gemini_sdk = gemini_client.client
    openai_key = state.openai_api_key or ""

    with state.collection_lock:
        mod_report = state.moderator.generate_moderation_report(state.collection)
        collection_snapshot = {
            "collection_count": len(state.collection),
            "safe_rate_percentage": mod_report["safe_rate_percentage"],
        }

    result = state.chatbot.chat(
        cleaned_message,
        payload.history,
        gemini_api_key=gemini_key,
        gemini_model=gemini_model,
        gemini_sdk_client=gemini_sdk,
        openai_api_key=openai_key,
        openai_model=DEFAULT_GPT4_MODEL,
        db_manager=db_manager,
        collection_snapshot=collection_snapshot,
    )
    return ChatResponse(**result.model_dump())
