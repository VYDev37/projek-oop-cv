"""
Unit Test: tests/test_factory_and_database.py
Deskripsi: Pengujian tambahan:
           1. Factory Pattern: VisionClientFactory (create, register, kasus negatif).
           2. Lazy import: vision_client dapat diimpor tanpa OpenCV/NumPy.
           3. DatabaseManager: koneksi selalu ditutup, commit & rollback berjalan benar.
"""

import sqlite3
import subprocess
import sys
from pathlib import Path

import pytest
from PIL import Image

from vision_client import (
    VisionClient,
    VisionClientFactory,
    MockVisionClient,
    GeminiVisionClient,
    GPT4VisionClient,
    YoloVisionClient,
    ImageAnalysisService,
    PhotoAnalysisResult,
)
from database import DatabaseManager

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class TestVisionClientFactory:
    """Pengujian Factory Pattern pada pembuatan provider Vision AI."""

    @pytest.mark.parametrize(
        "name, expected_cls",
        [
            ("mock", MockVisionClient),
            ("gemini", GeminiVisionClient),
            ("gpt4", GPT4VisionClient),
            ("yolo", YoloVisionClient),
        ],
    )
    def test_create_returns_correct_subclass(self, name, expected_cls):
        client = VisionClientFactory.create(name)
        assert isinstance(client, expected_cls)
        assert isinstance(client, VisionClient)

    def test_create_is_case_insensitive(self):
        assert isinstance(VisionClientFactory.create("  MoCk "), MockVisionClient)

    def test_create_unknown_provider_raises_value_error(self):
        with pytest.raises(ValueError):
            VisionClientFactory.create("provider-tidak-ada")

    def test_register_rejects_non_vision_client(self):
        with pytest.raises(TypeError):
            VisionClientFactory.register("palsu", dict)

    def test_register_new_provider_without_changing_factory(self):
        class CustomClient(MockVisionClient):
            pass

        VisionClientFactory.register("custom-test", CustomClient)
        try:
            assert isinstance(VisionClientFactory.create("custom-test"), CustomClient)
            assert "custom-test" in VisionClientFactory.available_providers()
        finally:
            VisionClientFactory.unregister("custom-test")

    def test_factory_product_works_with_strategy_service(self):
        service = ImageAnalysisService(strategy=VisionClientFactory.create("mock"))
        result = service.analyze_image(Image.new("RGB", (64, 64)), image_name="kopi.jpg")
        assert isinstance(result, PhotoAnalysisResult)


def test_vision_client_import_does_not_require_cv2_or_numpy():
    """Mock/Gemini/GPT-4 harus bisa dipakai tanpa OpenCV & NumPy (lazy import)."""
    code = (
        "import sys; sys.modules['cv2'] = None; sys.modules['numpy'] = None; "
        "import vision_client; print('OK')"
    )
    proc = subprocess.run(
        [sys.executable, "-c", code], cwd=PROJECT_ROOT, capture_output=True, text=True
    )
    assert proc.returncode == 0, proc.stderr
    assert "OK" in proc.stdout


class TestDatabaseConnection:
    """Pengujian pengelolaan koneksi SQLite pada DatabaseManager."""

    def test_log_and_statistics(self, tmp_path):
        db = DatabaseManager(db_path=tmp_path / "uji.db")
        row_id = db.log_traffic_vehicle(track_id=1, vehicle_type="car", confidence=0.9)
        assert row_id == 1
        stats = db.get_system_statistics()
        assert stats["total_vehicles"] == 1

    def test_connection_is_closed_after_use(self, tmp_path):
        db = DatabaseManager(db_path=tmp_path / "uji.db")
        with db._connection() as conn:
            pass
        with pytest.raises(sqlite3.ProgrammingError):
            conn.execute("SELECT 1")

    def test_rollback_on_error(self, tmp_path):
        db = DatabaseManager(db_path=tmp_path / "uji.db")
        with pytest.raises(RuntimeError):
            with db._connection() as conn:
                conn.execute(
                    "INSERT INTO traffic_logs (timestamp, track_id, vehicle_type) VALUES ('t', 1, 'car')"
                )
                raise RuntimeError("gagal")
        assert db.get_system_statistics()["total_vehicles"] == 0


def test_yolo_model_path_default_and_onnx_support():
    """Memastikan default YOLO_MODEL_PATH mengarah ke yolo26n.pt dan mendukung path .onnx."""
    import config

    assert config.YOLO_MODEL_PATH.name == "yolo26n.pt"
    assert config.DEFAULT_YOLO_MODEL == config.YOLO_MODEL_PATH
    onnx_resolved = config._resolve_model_path("models/yolo26n.onnx")
    assert onnx_resolved.suffix == ".onnx"
    assert onnx_resolved.name == "yolo26n.onnx"


def test_track_id_deduplication_triggers_gemini_once_and_resets(tmp_path):
    """Memastikan validasi helm Gemini AI hanya dipicu 1x per track_id hingga counter di-reset."""
    import numpy as np
    from unittest.mock import MagicMock
    from database import DatabaseManager
    from detector import ViolationCandidate
    from gemini_client import RiderSafetyValidation
    from pipeline import TrafficMonitoringPipeline

    class StubDetector:
        def __init__(self):
            self.processed_violation_ids = set()
            self.total_counted = 0
            self.conf_threshold = 0.35

        def reset_counters(self):
            self.processed_violation_ids.clear()
            self.total_counted = 0

        def process_frame(self, frame, line_ratio=0.65):
            tid = 7
            candidates = []
            if tid not in self.processed_violation_ids:
                self.processed_violation_ids.add(tid)
                candidates.append(
                    ViolationCandidate(
                        track_id=tid,
                        vehicle_type="motorcycle",
                        vehicle_bbox=(10, 10, 80, 90),
                        rider_crop=np.zeros((40, 40, 3), dtype=np.uint8),
                        plate_crop=np.zeros((20, 60, 3), dtype=np.uint8),
                        timestamp="2026-12-23 19:00:00",
                    )
                )
            return frame, candidates, {"newly_counted": []}

    mock_gemini = MagicMock()
    mock_gemini.validate_rider_safety.return_value = RiderSafetyValidation(
        is_helmet_present=False,
        helmet_worn_properly=False,
        helmet_type="TIDAK_ADA",
        jacket_present=False,
        other_attributes=[],
        violation_detected=True,
        violation_reasons=["Tidak memakai helm"],
        severity_level="HIGH",
        confidence_score=0.95,
        officer_notes="Uji deduplikasi",
        recommended_action="TILANG_ELEKTRONIK",
    )
    mock_ocr = MagicMock()
    mock_ocr.read_license_plate.return_value = ("B 1234 XYZ", 0.9)

    det = StubDetector()
    db = DatabaseManager(tmp_path / "dedup.db")
    pipe = TrafficMonitoringPipeline(
        detector=det,
        ocr=mock_ocr,
        gemini=mock_gemini,
        database=db,
        async_ai=False,
    )

    dummy_frame = np.zeros((120, 160, 3), dtype=np.uint8)
    for _ in range(5):
        pipe.process_frame(dummy_frame)

    assert mock_gemini.validate_rider_safety.call_count == 1

    det.reset_counters()
    pipe.process_frame(dummy_frame)
    assert mock_gemini.validate_rider_safety.call_count == 2
