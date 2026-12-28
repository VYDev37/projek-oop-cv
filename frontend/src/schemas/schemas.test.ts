import { describe, expect, it } from 'vitest';
import {
  AppConfigSchema,
  BatchAnalyzeResponseSchema,
  ChatRequestSchema,
  ChatResponseSchema,
  CollectionResponseSchema,
  CompareProvidersResponseSchema,
  DocumentVerifyFormSchema,
  LiveAlertsEventSchema,
  RegisterStreamUrlRequestSchema,
  RegisterStreamUrlResponseSchema,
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

  it('validates BatchAnalyzeResponseSchema, CompareProvidersResponseSchema, and gpt4 strategy', () => {
    const cfg = AppConfigSchema.safeParse({
      gemini_connected: false,
      openai_connected: true,
      gemini_model: 'gemini-3.1-flash-lite',
      vision_strategy: 'gpt4',
      active_strategy_class: 'GPT4VisionClient',
      conf_threshold: 0.25,
      line_ratio: 0.65,
      collection_count: 0,
      safe_rate_percentage: 100,
    });
    expect(cfg.success).toBe(true);

    const batch = BatchAnalyzeResponseSchema.safeParse({
      processed_count: 1,
      requested_count: 1,
      strategy_class: 'MockVisionClient',
      items: [],
      moderation_report: {
        total_photos: 1,
        safe_count: 1,
        unsafe_count: 0,
        safe_rate_percentage: 100,
        status: 'BERSIH',
      },
    });
    expect(batch.success).toBe(true);

    const comp = CompareProvidersResponseSchema.safeParse({
      provider_a: {
        name: 'GPT4VisionClient',
        caption: 'Mobil sedan',
        tags: ['mobil', 'jalanan'],
        kategori: 'Kendaraan',
        is_safe: true,
        processing_time_ms: 102,
      },
      provider_b: {
        name: 'MockVisionClient',
        caption: 'Kendaraan bermotor',
        tags: ['mobil', 'otomotif'],
        kategori: 'Kendaraan',
        is_safe: true,
        processing_time_ms: 5,
      },
      shared_tags: ['mobil'],
      tag_agreement_rate: 33.3,
    });
    expect(comp.success).toBe(true);
  });

  it('validates ChatRequestSchema and ChatResponseSchema', () => {
    expect(
      ChatRequestSchema.safeParse({
        message: '  Apa pasal helm SNI?  ',
        history: [{ role: 'user', content: 'Halo' }],
      }).success
    ).toBe(true);

    expect(
      ChatRequestSchema.safeParse({
        message: '   ',
        history: [],
      }).success
    ).toBe(false);

    expect(
      ChatResponseSchema.safeParse({
        reply: 'Pasal 291 UU LLAJ.',
        provider: 'Gemini',
        model: 'gemini-3.1-flash-lite',
        grounded_with_search: true,
        guardrail_blocked: false,
        sources: [{ title: 'UU LLAJ', uri: 'https://example.go.id', source_type: 'web' }],
        context_used: ['kb:helm_sni'],
      }).success
    ).toBe(true);
  });

  it('validates RegisterStreamUrlRequestSchema, RegisterStreamUrlResponseSchema, and LiveAlertsEventSchema', () => {
    expect(
      RegisterStreamUrlRequestSchema.safeParse({
        url: 'rtsp://admin:pass@cam.example.com:554/stream1',
      }).success
    ).toBe(true);

    expect(
      RegisterStreamUrlRequestSchema.safeParse({
        url: 'ftp://example.com/stream',
      }).success
    ).toBe(false);

    expect(
      RegisterStreamUrlResponseSchema.safeParse({
        stream_id: 'abc1234567',
        masked_url: 'rtsp://admin:••••@cam.example.com:554/stream1',
      }).success
    ).toBe(true);

    const parsedAlerts = LiveAlertsEventSchema.safeParse({
      fps: 20.5,
      total_counted: 4,
      ai_queue_size: 2,
      stream_paused: true,
      vehicle_counts: { motorcycle: 3, car: 1 },
      alerts: [],
    });
    expect(parsedAlerts.success).toBe(true);
  });
});
