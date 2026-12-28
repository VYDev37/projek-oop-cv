"""Tests for FastAPI backend endpoints in api.py."""

import io
from PIL import Image
from fastapi.testclient import TestClient

import api as api_module


client = TestClient(api_module.app)


def _make_jpeg_bytes(color=(120, 140, 160)) -> bytes:
    img = Image.new("RGB", (120, 90), color=color)
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def test_health_and_config_roundtrip():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

    cfg = client.get("/api/config")
    assert cfg.status_code == 200
    body = cfg.json()
    assert "vision_strategy" in body
    assert "conf_threshold" in body
    assert "line_ratio" in body

    upd = client.put(
        "/api/config",
        json={
            "vision_strategy": "mock",
            "conf_threshold": 0.4,
            "line_ratio": 0.7,
        },
    )
    assert upd.status_code == 200
    upd_body = upd.json()
    assert upd_body["vision_strategy"] == "mock"
    assert upd_body["active_strategy_class"] == "MockVisionClient"
    assert upd_body["conf_threshold"] == 0.4
    assert upd_body["line_ratio"] == 0.7


def test_inspect_image_with_mock_strategy(monkeypatch):
    client.put("/api/config", json={"vision_strategy": "mock"})

    # Hindari pemanggilan YOLO berat saat unit test API dengan stub process_static_image
    import numpy as np

    def fake_static_image(img):
        return (
            img.copy(),
            [
                {
                    "id": 1,
                    "track_id": 101,
                    "vehicle_type": "motorcycle",
                    "bbox": (10, 10, 100, 80),
                    "plate_bbox": None,
                    "rider_bbox": (20, 5, 80, 60),
                    "license_plate": "B 1234 XYZ",
                    "violation_detected": True,
                    "violation_type": "TANPA_HELM",
                    "severity": "HIGH",
                    "helmet_status": "TIDAK_PAKAI",
                    "recommended_action": "TILANG_ELEKTRONIK",
                    "officer_notes": "Simulasi unit test",
                    "timestamp": "2026-12-17 20:00:00",
                    "analysis_source": "Mock Test",
                    "rider_role_description": "Pengendara utama",
                    "violation_reasons": ["Tidak memakai helm"],
                    "is_simulated": True,
                }
            ],
            {
                "total_vehicles": 1,
                "total_violations": 1,
                "compliance_rate": 0.0,
                "analysis_mode": "Mock Test",
                "scene_summary": "Ringkasan uji coba",
            },
        )

    monkeypatch.setattr(api_module.pipeline, "process_static_image", fake_static_image)

    img_bytes = _make_jpeg_bytes()
    resp = client.post(
        "/api/inspect/image",
        files={"file": ("mobil_test.jpg", img_bytes, "image/jpeg")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["summary"]["total_vehicles"] == 1
    assert len(data["inspections"]) == 1
    assert data["inspections"][0]["license_plate"] == "B 1234 XYZ"
    assert data["oop_result"] is not None
    assert data["oop_result"]["provider"] == "Mock Vision Engine (Offline)"


def test_violations_stats_and_collection():
    v_resp = client.get("/api/violations?limit=10")
    assert v_resp.status_code == 200
    assert "items" in v_resp.json()

    s_resp = client.get("/api/stats")
    assert s_resp.status_code == 200
    s_data = s_resp.json()
    assert "total_vehicles" in s_data
    assert "compliance_rate" in s_data

    c_resp = client.get("/api/collection")
    assert c_resp.status_code == 200
    c_data = c_resp.json()
    assert "items" in c_data
    assert "moderation_report" in c_data


def test_verify_document_sample_match():
    resp = client.post(
        "/api/documents/verify",
        data={"source": "sample_match", "target_plate": "B 1234 ABC"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "match_status" in data
    assert "document" in data
    assert data["document"]["document_type"] in ("STNK", "SIM", "TIDAK_DIKETAHUI")


def test_reset_endpoint():
    resp = client.post("/api/reset")
    assert resp.status_code == 200
    assert resp.json()["status"] == "reset"
    assert resp.json()["config"]["collection_count"] == 0


def test_violations_handles_null_track_id_and_nan_fields(monkeypatch):
    import pandas as pd

    fake_df = pd.DataFrame(
        [
            {
                "id": 99,
                "timestamp": "2026-12-18 17:00:00",
                "track_id": float("nan"),
                "vehicle_type": "motorcycle",
                "license_plate": float("nan"),
                "violation_type": "TANPA_HELM",
                "helmet_status": float("nan"),
                "gemini_confidence": float("nan"),
                "severity": float("nan"),
                "status_tilang": float("nan"),
                "evidence_rider_path": float("nan"),
                "evidence_plate_path": float("nan"),
                "gemini_safety_validation": float("nan"),
            }
        ]
    )

    monkeypatch.setattr(
        api_module.db_manager, "get_violations_dataframe", lambda limit=100: fake_df
    )

    resp = client.get("/api/violations?limit=10")
    assert resp.status_code == 200
    items = resp.json()["items"]
    assert len(items) == 1
    assert items[0]["id"] == 99
    assert items[0]["track_id"] is None
    assert items[0]["gemini_confidence"] == 0.0
    assert items[0]["license_plate"] == "TIDAK_TERBACA"
    assert items[0]["rider_image_url"] is None
    assert items[0]["plate_image_url"] is None
    assert items[0]["gemini_safety_validation"] == {}


def test_inspect_image_empty_and_oversized_rejected(monkeypatch):
    empty_resp = client.post(
        "/api/inspect/image",
        files={"file": ("empty.jpg", b"", "image/jpeg")},
    )
    assert empty_resp.status_code == 400

    monkeypatch.setattr(api_module, "MAX_IMAGE_UPLOAD_BYTES", 16)
    oversized_resp = client.post(
        "/api/inspect/image",
        files={"file": ("big.jpg", _make_jpeg_bytes(), "image/jpeg")},
    )
    assert oversized_resp.status_code == 413


def test_stream_video_missing_id_returns_404():
    resp = client.get("/api/stream/video?source=uploaded&video_id=nonexistent_id")
    assert resp.status_code == 404


def test_database_parameterized_limit(tmp_path):
    from database import DatabaseManager

    db = DatabaseManager(tmp_path / "param_limit.db")
    db.log_violation(vehicle_type="motorcycle", violation_type="TANPA_HELM")
    db.log_violation(vehicle_type="motorcycle", violation_type="TANPA_HELM")

    df = db.get_violations_dataframe(limit=1)
    assert len(df) == 1


def test_config_gpt4_strategy_and_openai_key():
    upd = client.put(
        "/api/config",
        json={"vision_strategy": "gpt4", "openai_api_key": ""},
    )
    assert upd.status_code == 200
    body = upd.json()
    assert body["vision_strategy"] == "gpt4"
    assert body["active_strategy_class"] == "GPT4VisionClient"
    assert body["openai_connected"] is False


def test_batch_analysis_upload_and_safety_filter():
    client.post("/api/reset")
    client.put("/api/config", json={"vision_strategy": "mock"})

    resp = client.post(
        "/api/inspect/batch",
        data={"use_samples": "false"},
        files=[
            ("files", ("safe_pantai.jpg", _make_jpeg_bytes((100, 180, 220)), "image/jpeg")),
            ("files", ("unsafe_hazard.jpg", _make_jpeg_bytes((220, 40, 40)), "image/jpeg")),
        ],
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["processed_count"] == 2
    assert data["requested_count"] == 2
    assert data["moderation_report"]["safe_count"] >= 1
    assert data["moderation_report"]["unsafe_count"] >= 1

    safe_res = client.get("/api/collection?safety=safe")
    assert safe_res.status_code == 200
    assert all(item["is_safe"] is True for item in safe_res.json()["items"])

    unsafe_res = client.get("/api/collection?safety=unsafe")
    assert unsafe_res.status_code == 200
    assert all(item["is_safe"] is False for item in unsafe_res.json()["items"])

    client.post("/api/reset")


def test_compare_providers_endpoint():
    resp = client.post(
        "/api/inspect/compare",
        data={"provider_a": "gpt4", "provider_b": "mock"},
        files={"file": ("mobil_compare.jpg", _make_jpeg_bytes(), "image/jpeg")},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert "provider_a" in body
    assert "provider_b" in body
    assert "shared_tags" in body
    assert "tag_agreement_rate" in body


def test_config_persists_api_keys_to_env_and_returns_masked_preview(monkeypatch, tmp_path):
    temp_env = tmp_path / ".env"
    monkeypatch.setattr(api_module, "ENV_FILE_PATH", temp_env)

    orig_gemini_key = api_module.gemini_client.api_key
    orig_gemini_client = api_module.gemini_client.client
    orig_gemini_model = api_module.gemini_client.model_name
    orig_openai_key = api_module.state.openai_api_key

    try:
        resp = client.put(
            "/api/config",
            json={
                "gemini_api_key": "demo-gemini-key-1234ABCD",
                "openai_api_key": "demo-openai-key-9988WXYZ",
                "gemini_model": "gemini-3.6-flash",
            },
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["gemini_connected"] is True
        assert body["openai_connected"] is True
        assert body["gemini_key_preview"] == "demo••••ABCD"
        assert body["openai_key_preview"] == "demo••••WXYZ"

        env_text = temp_env.read_text(encoding="utf-8")
        assert "GEMINI_API_KEY=demo-gemini-key-1234ABCD" in env_text
        assert "OPENAI_API_KEY=demo-openai-key-9988WXYZ" in env_text
        assert "GEMINI_MODEL=gemini-3.6-flash" in env_text

        # Tolak newline injection pada konfigurasi .env
        bad_resp = client.put(
            "/api/config",
            json={"gemini_api_key": "demo-key\nMALICIOUS=1"},
        )
        assert bad_resp.status_code == 400
    finally:
        api_module.gemini_client.api_key = orig_gemini_key
        api_module.gemini_client.client = orig_gemini_client
        api_module.gemini_client.model_name = orig_gemini_model
        api_module.state.openai_api_key = orig_openai_key


def test_chat_endpoint_rate_limit(monkeypatch):
    monkeypatch.setattr(api_module, "CHAT_RATE_LIMIT_MAX", 2)
    api_module.state.chat_rate_buckets.clear()
    try:
        r1 = client.post("/api/chat", json={"message": "Resep nasi goreng", "history": []})
        r2 = client.post("/api/chat", json={"message": "Resep nasi goreng", "history": []})
        r3 = client.post("/api/chat", json={"message": "Resep nasi goreng", "history": []})
        assert r1.status_code == 200
        assert r2.status_code == 200
        assert r3.status_code == 429
    finally:
        api_module.state.chat_rate_buckets.clear()


def test_stream_register_url_ssrf_and_masking(monkeypatch):
    # Blokir skema non-rtsp/http dan alamat loopback/metadata
    for bad_url in (
        "file:///etc/passwd",
        "http://127.0.0.1:8000/stream",
        "http://169.254.169.254/latest/meta-data",
    ):
        resp = client.post("/api/stream/register-url", json={"url": bad_url})
        assert resp.status_code == 400

    # Stub DNS resolution untuk URL publik valid + kredensial
    monkeypatch.setattr(
        api_module.socket,
        "getaddrinfo",
        lambda host, port: [(2, 1, 6, "", ("93.184.216.34", 0))],
    )
    ok_resp = client.post(
        "/api/stream/register-url",
        json={"url": "rtsp://admin:rahasia123@cam.example.com:554/live"},
    )
    assert ok_resp.status_code == 200
    body = ok_resp.json()
    assert body["stream_id"]
    assert "rahasia123" not in body["masked_url"]
    assert body["masked_url"] == "rtsp://admin:••••@cam.example.com:554/live"


def test_stream_control_and_snapshot_scan(monkeypatch):
    # Pause & Resume
    p_resp = client.post("/api/stream/control", json={"action": "pause"})
    assert p_resp.status_code == 200
    assert p_resp.json()["stream_paused"] is True

    r_resp = client.post("/api/stream/control", json={"action": "resume"})
    assert r_resp.status_code == 200
    assert r_resp.json()["stream_paused"] is False

    # Snapshot scan tanpa frame aktif -> 400
    with api_module.state.frame_lock:
        api_module.state.last_raw_frame = None
    empty_snap = client.post("/api/stream/snapshot-scan")
    assert empty_snap.status_code == 400

    # Snapshot scan dengan frame aktif -> 200
    import numpy as np

    client.put("/api/config", json={"vision_strategy": "mock"})
    monkeypatch.setattr(
        api_module.pipeline,
        "process_static_image",
        lambda img: (
            img.copy(),
            [],
            {
                "total_vehicles": 1,
                "total_violations": 0,
                "compliance_rate": 100.0,
                "analysis_mode": "Mock",
                "scene_summary": "Snapshot aman",
            },
        ),
    )
    with api_module.state.frame_lock:
        api_module.state.last_raw_frame = np.zeros((90, 120, 3), dtype=np.uint8)

    try:
        snap_resp = client.post("/api/stream/snapshot-scan")
        assert snap_resp.status_code == 200
        snap_body = snap_resp.json()
        assert snap_body["summary"]["total_vehicles"] == 1
        assert snap_body["summary"]["scene_summary"] == "Snapshot aman"
    finally:
        with api_module.state.frame_lock:
            api_module.state.last_raw_frame = None
