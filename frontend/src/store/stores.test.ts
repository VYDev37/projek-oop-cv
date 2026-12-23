import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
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
      alerts: [],
    });
    expect(useMonitoringStore.getState().fps).toBe(24.5);
    expect(useMonitoringStore.getState().totalCounted).toBe(10);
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
});
