import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { fetchJson } from '../lib/apiClient';
import {
  StaticInspectionResponseSchema,
  StreamFrameResponseSchema,
  UploadVideoResponseSchema,
  type StaticInspectionResponse,
  type ViolationAlert,
} from '../schemas';

export type MonitoringSourceType =
  | 'demo_video'
  | 'upload_video'
  | 'webcam_live'
  | 'upload_photo'
  | 'camera_photo';

export type SseConnectionStatus = 'idle' | 'connected' | 'reconnecting';

export interface MonitoringState {
  sourceType: MonitoringSourceType;
  isStreaming: boolean;
  sseStatus: SseConnectionStatus;
  uploadedVideoId: string | null;
  uploadedVideoName: string | null;
  fps: number;
  totalCounted: number;
  recentAlerts: ViolationAlert[];
  webcamAnnotatedFrame: string | null;
  inspectionResult: StaticInspectionResponse | null;
  isInspecting: boolean;
  isUploadingVideo: boolean;
  error: string | null;
}

export interface MonitoringActions {
  setSourceType: (sourceType: MonitoringSourceType) => void;
  setStreaming: (streaming: boolean) => void;
  setSseStatus: (status: SseConnectionStatus) => void;
  uploadVideo: (file: File) => Promise<void>;
  inspectImage: (file: Blob, filename?: string) => Promise<void>;
  sendWebcamFrame: (blob: Blob, lineRatio: number) => Promise<boolean>;
  pushLiveAlerts: (payload: {
    fps: number;
    total_counted: number;
    alerts: ViolationAlert[];
  }) => void;
  resetLiveState: () => void;
  clearInspection: () => void;
  clearError: () => void;
}

export type MonitoringStore = MonitoringState & MonitoringActions;

export const useMonitoringStore = create<MonitoringStore>()(
  subscribeWithSelector((set) => ({
    sourceType: 'demo_video',
    isStreaming: false,
    sseStatus: 'idle',
    uploadedVideoId: null,
    uploadedVideoName: null,
    fps: 0,
    totalCounted: 0,
    recentAlerts: [],
    webcamAnnotatedFrame: null,
    inspectionResult: null,
    isInspecting: false,
    isUploadingVideo: false,
    error: null,

    setSourceType: (sourceType) =>
      set({
        sourceType,
        isStreaming: false,
        webcamAnnotatedFrame: null,
        error: null,
      }),

    setStreaming: (isStreaming) =>
      set((state) => ({
        isStreaming,
        sseStatus: isStreaming ? state.sseStatus : 'idle',
        webcamAnnotatedFrame: isStreaming ? state.webcamAnnotatedFrame : null,
      })),

    setSseStatus: (sseStatus) => set({ sseStatus }),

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
        recentAlerts: payload.alerts,
      }),

    resetLiveState: () =>
      set({
        isStreaming: false,
        sseStatus: 'idle',
        uploadedVideoId: null,
        uploadedVideoName: null,
        fps: 0,
        totalCounted: 0,
        recentAlerts: [],
        webcamAnnotatedFrame: null,
        inspectionResult: null,
        error: null,
      }),

    clearInspection: () => set({ inspectionResult: null }),
    clearError: () => set({ error: null }),
  }))
);
