import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useChatStore,
  useCollectionStore,
  useConfigStore,
  useMonitoringStore,
  useViolationsStore,
} from './index';

function mockFetchOnce(payload: unknown, ok = true, status = 200) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok,
      status,
      json: async () => payload,
    })
  );
}

describe('Zustand Stores', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches and updates config via useConfigStore with subscribeWithSelector', async () => {
    const listener = vi.fn();
    const unsub = useConfigStore.subscribe((s) => s.vision_strategy, listener);

    mockFetchOnce({
      gemini_connected: true,
      gemini_model: 'gemini-3.1-flash-lite',
      vision_strategy: 'mock',
      active_strategy_class: 'MockVisionClient',
      conf_threshold: 0.35,
      line_ratio: 0.65,
      collection_count: 2,
      safe_rate_percentage: 100,
    });

    await useConfigStore.getState().fetchConfig();

    expect(useConfigStore.getState().vision_strategy).toBe('mock');
    expect(useConfigStore.getState().active_strategy_class).toBe('MockVisionClient');
    expect(listener).toHaveBeenCalledWith('mock', 'yolov8');

    unsub();
  });

  it('toggles theme in useConfigStore', () => {
    const initial = useConfigStore.getState().theme;
    useConfigStore.getState().toggleTheme();
    expect(useConfigStore.getState().theme).not.toBe(initial);
  });

  it('updates sourceType and live alerts in useMonitoringStore', () => {
    useMonitoringStore.getState().setSourceType('upload_photo');
    expect(useMonitoringStore.getState().sourceType).toBe('upload_photo');
    expect(useMonitoringStore.getState().isStreaming).toBe(false);

    useMonitoringStore.getState().pushLiveAlerts({
      fps: 24.5,
      total_counted: 10,
      ai_queue_size: 2,
      stream_paused: false,
      vehicle_counts: { motorcycle: 6, car: 4 },
      alerts: [],
    });
    expect(useMonitoringStore.getState().fps).toBe(24.5);
    expect(useMonitoringStore.getState().totalCounted).toBe(10);
    expect(useMonitoringStore.getState().aiQueueSize).toBe(2);
    expect(useMonitoringStore.getState().vehicleCounts.motorcycle).toBe(6);
  });

  it('registers stream URL, toggles pause, and scans snapshot in useMonitoringStore', async () => {
    mockFetchOnce({
      stream_id: 'strm123',
      masked_url: 'rtsp://cam.example.com/live',
    });
    const ok = await useMonitoringStore
      .getState()
      .registerStreamUrl('rtsp://cam.example.com/live');
    expect(ok).toBe(true);
    expect(useMonitoringStore.getState().registeredStreamId).toBe('strm123');

    mockFetchOnce({ stream_paused: true });
    await useMonitoringStore.getState().togglePause();
    expect(useMonitoringStore.getState().isPaused).toBe(true);

    mockFetchOnce({
      annotated_image_url: '/media/annotated/snap_1.jpg',
      inspections: [],
      summary: {
        total_vehicles: 2,
        total_violations: 1,
        compliance_rate: 50,
        analysis_mode: 'YOLO + Gemini',
        scene_summary: '1 pelanggaran helm',
      },
      oop_result: null,
      oop_warning: null,
    });
    await useMonitoringStore.getState().scanCurrentSnapshot();
    expect(useMonitoringStore.getState().snapshotResult?.summary.total_violations).toBe(1);
  });

  it('fetches violations and selects first record in useViolationsStore', async () => {
    mockFetchOnce({
      items: [
        {
          id: 42,
          timestamp: '2026-12-17 20:10:00',
          track_id: 7,
          vehicle_type: 'motorcycle',
          license_plate: 'D 4567 ZZZ',
          violation_type: 'TANPA_HELM',
          helmet_status: 'TIDAK_PAKAI',
          gemini_confidence: 0.91,
          severity: 'HIGH',
          status_tilang: 'TERKONFIRMASI_TILANG',
          rider_image_url: null,
          plate_image_url: null,
          gemini_safety_validation: {},
        },
      ],
      total: 1,
    });

    await useViolationsStore.getState().fetchViolations();
    expect(useViolationsStore.getState().items).toHaveLength(1);
    expect(useViolationsStore.getState().selectedId).toBe(42);
  });

  it('fetches collection items and popular tags in useCollectionStore', async () => {
    mockFetchOnce({
      items: [],
      total: 0,
      popular_tags: [{ tag: 'etle', count: 4 }],
      moderation_report: {
        total_photos: 0,
        safe_count: 0,
        unsafe_count: 0,
        safe_rate_percentage: 100,
        status: 'BERSIH',
      },
    });

    await useCollectionStore.getState().fetchCollection('etle', 'Semua Kategori');
    expect(useCollectionStore.getState().popularTags[0]?.tag).toBe('etle');
  });

  it('sends and clears messages in useChatStore with subscribeWithSelector', async () => {
    useChatStore.getState().clearMessages();
    const listener = vi.fn();
    const unsub = useChatStore.subscribe((s) => s.messages.length, listener);

    mockFetchOnce({
      reply: 'Pasal 291 UU LLAJ mengatur kewajiban helm SNI.',
      provider: 'Gemini',
      model: 'gemini-3.1-flash-lite',
      grounded_with_search: true,
      guardrail_blocked: false,
      sources: [{ title: 'UU LLAJ', uri: 'https://example.go.id', source_type: 'web' }],
      context_used: ['kb:helm_sni'],
      notice: null,
    });

    await useChatStore.getState().sendMessage('Apa aturan helm SNI?');

    expect(useChatStore.getState().messages).toHaveLength(2);
    expect(useChatStore.getState().messages[1]?.provider).toBe('Gemini');
    expect(listener).toHaveBeenCalled();

    useChatStore.getState().clearMessages();
    expect(useChatStore.getState().messages).toHaveLength(0);
    unsub();
  });
});
