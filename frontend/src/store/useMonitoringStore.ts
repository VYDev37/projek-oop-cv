import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { fetchJson } from '../lib/apiClient';
import {
  RegisterStreamUrlRequestSchema,
  RegisterStreamUrlResponseSchema,
  StaticInspectionResponseSchema,
  StreamControlResponseSchema,
  StreamFrameResponseSchema,
  UploadVideoResponseSchema,
  type StaticInspectionResponse,
  type ViolationAlert,
} from '../schemas';

export type MonitoringSourceType =
  | 'demo_video'
  | 'upload_video'
  | 'stream_url'
  | 'webcam_live'
  | 'upload_photo'
  | 'camera_photo';

export type SseConnectionStatus = 'idle' | 'connected' | 'reconnecting';

export interface MonitoringState {
  sourceType: MonitoringSourceType;
  isStreaming: boolean;
  isPaused: boolean;
  sseStatus: SseConnectionStatus;
  uploadedVideoId: string | null;
  uploadedVideoName: string | null;
  registeredStreamId: string | null;
  registeredStreamLabel: string | null;
  fps: number;
  totalCounted: number;
  aiQueueSize: number;
  vehicleCounts: Record<string, number>;
  recentAlerts: ViolationAlert[];
  webcamAnnotatedFrame: string | null;
  inspectionResult: StaticInspectionResponse | null;
  snapshotResult: StaticInspectionResponse | null;
  isInspecting: boolean;
  isSnapshotScanning: boolean;
  isUploadingVideo: boolean;
  isRegisteringUrl: boolean;
  streamError: string | null;
  streamSessionKey: number;
  error: string | null;
}

export interface MonitoringActions {
  setSourceType: (sourceType: MonitoringSourceType) => void;
  setStreaming: (streaming: boolean) => void;
  togglePause: () => Promise<void>;
  setSseStatus: (status: SseConnectionStatus) => void;
  uploadVideo: (file: File) => Promise<void>;
  registerStreamUrl: (url: string) => Promise<boolean>;
  inspectImage: (file: Blob, filename?: string) => Promise<void>;
  scanCurrentSnapshot: () => Promise<void>;
  sendWebcamFrame: (blob: Blob, lineRatio: number) => Promise<boolean>;
  setStreamError: (msg: string | null) => void;
  reconnectStream: () => void;
  pushLiveAlerts: (payload: {
    fps: number;
    total_counted: number;
    ai_queue_size?: number;
    stream_paused?: boolean;
    vehicle_counts?: Record<string, number>;
    alerts: ViolationAlert[];
  }) => void;
  resetLiveState: () => void;
  clearInspection: () => void;
  clearSnapshotResult: () => void;
  clearError: () => void;
}

export type MonitoringStore = MonitoringState & MonitoringActions;

export const useMonitoringStore = create<MonitoringStore>()(
  subscribeWithSelector((set, get) => ({
    sourceType: 'demo_video',
    isStreaming: false,
    isPaused: false,
    sseStatus: 'idle',
    uploadedVideoId: null,
    uploadedVideoName: null,
    registeredStreamId: null,
    registeredStreamLabel: null,
    fps: 0,
    totalCounted: 0,
    aiQueueSize: 0,
    vehicleCounts: {},
    recentAlerts: [],
    webcamAnnotatedFrame: null,
    inspectionResult: null,
    snapshotResult: null,
    isInspecting: false,
    isSnapshotScanning: false,
    isUploadingVideo: false,
    isRegisteringUrl: false,
    streamError: null,
    streamSessionKey: 0,
    error: null,

    setSourceType: (sourceType) =>
      set({
        sourceType,
        isStreaming: false,
        isPaused: false,
        streamError: null,
        webcamAnnotatedFrame: null,
        error: null,
      }),

    setStreaming: (isStreaming) =>
      set((state) => ({
        isStreaming,
        isPaused: isStreaming ? false : false,
        streamError: isStreaming ? null : state.streamError,
        sseStatus: isStreaming ? state.sseStatus : 'idle',
        webcamAnnotatedFrame: isStreaming ? state.webcamAnnotatedFrame : null,
      })),

    togglePause: async () => {
      const nextAction = get().isPaused ? 'resume' : 'pause';
      try {
        const res = await fetchJson('/api/stream/control', StreamControlResponseSchema, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: nextAction }),
        });
        set({ isPaused: res.stream_paused, error: null });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Gagal mengubah status jeda stream',
        });
      }
    },

    setSseStatus: (sseStatus) => set({ sseStatus }),

    registerStreamUrl: async (rawUrl) => {
      const parsed = RegisterStreamUrlRequestSchema.safeParse({ url: rawUrl });
      if (!parsed.success) {
        set({ error: parsed.error.issues[0]?.message ?? 'URL stream tidak valid' });
        return false;
      }

      set({ isRegisteringUrl: true, error: null, streamError: null });
      try {
        const res = await fetchJson('/api/stream/register-url', RegisterStreamUrlResponseSchema, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        });
        set((state) => ({
          registeredStreamId: res.stream_id,
          registeredStreamLabel: res.masked_url,
          isRegisteringUrl: false,
          streamSessionKey: state.streamSessionKey + 1,
        }));
        return true;
      } catch (err) {
        set({
          isRegisteringUrl: false,
          error: err instanceof Error ? err.message : 'Gagal mendaftarkan URL stream',
        });
        return false;
      }
    },

    uploadVideo: async (file) => {
      set({ isUploadingVideo: true, error: null });
      try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetchJson('/api/stream/upload-video', UploadVideoResponseSchema, {
          method: 'POST',
          body: formData,
        });
        set({
          uploadedVideoId: res.video_id,
          uploadedVideoName: res.filename,
          isUploadingVideo: false,
        });
      } catch (err) {
        set({
          isUploadingVideo: false,
          error: err instanceof Error ? err.message : 'Gagal mengunggah video',
        });
      }
    },

    inspectImage: async (file, filename = 'foto_input.jpg') => {
      set({ isInspecting: true, error: null });
      try {
        const formData = new FormData();
        formData.append('file', file, filename);
        const res = await fetchJson('/api/inspect/image', StaticInspectionResponseSchema, {
          method: 'POST',
          body: formData,
        });
        set({ inspectionResult: res, isInspecting: false });
      } catch (err) {
        set({
          isInspecting: false,
          error: err instanceof Error ? err.message : 'Gagal memproses inspeksi citra',
        });
      }
    },

    scanCurrentSnapshot: async () => {
      if (get().isSnapshotScanning) return;
      set({ isSnapshotScanning: true, error: null });
      try {
        const res = await fetchJson('/api/stream/snapshot-scan', StaticInspectionResponseSchema, {
          method: 'POST',
        });
        set({ snapshotResult: res, isSnapshotScanning: false });
      } catch (err) {
        set({
          isSnapshotScanning: false,
          error: err instanceof Error ? err.message : 'Gagal memindai snapshot frame aktif',
        });
      }
    },

    setStreamError: (streamError) => set({ streamError }),

    reconnectStream: () =>
      set((state) => ({
        streamError: null,
        isPaused: false,
        isStreaming: true,
        streamSessionKey: state.streamSessionKey + 1,
      })),

    sendWebcamFrame: async (blob, lineRatio) => {
      try {
        const formData = new FormData();
        formData.append('file', blob, 'webcam_frame.jpg');
        formData.append('line_ratio', String(lineRatio));
        const res = await fetchJson('/api/stream/frame', StreamFrameResponseSchema, {
          method: 'POST',
          body: formData,
        });
        set({
          webcamAnnotatedFrame: res.annotated_frame_data_url,
          recentAlerts: res.alerts,
          totalCounted: res.total_counted,
          fps: res.fps,
          error: null,
        });
        return true;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Gagal memproses frame webcam',
        });
        return false;
      }
    },

    pushLiveAlerts: (payload) =>
      set({
        fps: payload.fps,
        totalCounted: payload.total_counted,
        aiQueueSize: payload.ai_queue_size ?? 0,
        isPaused: payload.stream_paused ?? false,
        vehicleCounts: payload.vehicle_counts ?? {},
        recentAlerts: payload.alerts,
      }),

    resetLiveState: () =>
      set({
        isStreaming: false,
        isPaused: false,
        sseStatus: 'idle',
        uploadedVideoId: null,
        uploadedVideoName: null,
        registeredStreamId: null,
        registeredStreamLabel: null,
        fps: 0,
        totalCounted: 0,
        aiQueueSize: 0,
        vehicleCounts: {},
        recentAlerts: [],
        webcamAnnotatedFrame: null,
        inspectionResult: null,
        snapshotResult: null,
        streamError: null,
        error: null,
      }),

    clearInspection: () => set({ inspectionResult: null }),
    clearSnapshotResult: () => set({ snapshotResult: null }),
    clearError: () => set({ error: null }),
  }))
);
