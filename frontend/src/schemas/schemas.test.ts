import { describe, expect, it } from 'vitest';
import {
  AppConfigSchema,
  CollectionResponseSchema,
  DocumentVerifyFormSchema,
  StaticInspectionResponseSchema,
  ViolationRecordSchema,
} from './index';

describe('Zod Schemas Validation', () => {
  it('validates AppConfigSchema with valid payload and rejects out-of-range threshold', () => {
    const valid = AppConfigSchema.safeParse({
      gemini_connected: false,
      gemini_model: 'gemini-3.1-flash-lite',
      vision_strategy: 'yolov8',
      active_strategy_class: 'YOLOv8VisionClient',
      conf_threshold: 0.25,
      line_ratio: 0.65,
      collection_count: 3,
      safe_rate_percentage: 66.7,
    });
    expect(valid.success).toBe(true);

    const invalid = AppConfigSchema.safeParse({
      gemini_connected: false,
      gemini_model: 'gemini-3.1-flash-lite',
      vision_strategy: 'unknown_engine',
      active_strategy_class: 'YOLOv8VisionClient',
      conf_threshold: 1.5,
      line_ratio: 0.65,
      collection_count: 0,
      safe_rate_percentage: 100,
    });
    expect(invalid.success).toBe(false);
  });

  it('validates DocumentVerifyFormSchema plate length rules', () => {
    expect(
      DocumentVerifyFormSchema.safeParse({
        source: 'sample_match',
        target_plate: 'B 1234 ABC',
      }).success
    ).toBe(true);

    const tooShort = DocumentVerifyFormSchema.safeParse({
      source: 'sample_match',
      target_plate: 'AB',
    });
    expect(tooShort.success).toBe(false);
  });

  it('validates StaticInspectionResponseSchema with defaults', () => {
    const res = StaticInspectionResponseSchema.safeParse({
      annotated_image_url: '/media/annotated/inspect_1.jpg',
      inspections: [
        {
          id: 1,
          track_id: 12,
          vehicle_type: 'motorcycle',
          license_plate: 'B 9999 XX',
          violation_detected: true,
          violation_type: 'TANPA_HELM',
          severity: 'HIGH',
          helmet_status: 'TIDAK_PAKAI',
          recommended_action: 'TILANG_ELEKTRONIK',
          officer_notes: 'Pengendara tidak mengenakan helm',
          timestamp: '2026-12-17 20:00:00',
          analysis_source: 'YOLO + Gemini',
        },
      ],
      summary: {
        total_vehicles: 1,
        total_violations: 1,
        compliance_rate: 0,
        analysis_mode: 'YOLO + Gemini Full-Image',
      },
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.inspections[0].violation_reasons).toEqual([]);
      expect(res.data.summary.scene_summary).toBe('');
    }
  });

  it('validates ViolationRecordSchema and CollectionResponseSchema', () => {
    const vRes = ViolationRecordSchema.safeParse({
      id: 5,
      timestamp: '2026-12-17 20:00:00',
      track_id: null,
      vehicle_type: 'motorcycle',
      license_plate: 'TIDAK_TERBACA',
      violation_type: 'TANPA_HELM',
      helmet_status: 'TIDAK_PAKAI',
      gemini_confidence: 0.92,
      severity: 'HIGH',
      status_tilang: 'TERKONFIRMASI_TILANG',
      rider_image_url: null,
      plate_image_url: null,
    });
    expect(vRes.success).toBe(true);

    const cRes = CollectionResponseSchema.safeParse({
      items: [],
      total: 0,
      popular_tags: [{ tag: 'etle', count: 2 }],
      moderation_report: {
        total_photos: 0,
        safe_count: 0,
        unsafe_count: 0,
        safe_rate_percentage: 100,
        status: 'BERSIH',
      },
    });
    expect(cRes.success).toBe(true);
  });
});
