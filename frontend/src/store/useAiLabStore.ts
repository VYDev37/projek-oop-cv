import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { fetchJson } from '../lib/apiClient';
import {
  BatchAnalyzeResponseSchema,
  CompareProvidersResponseSchema,
  type BatchAnalyzeResponse,
  type CompareProvidersResponse,
  type VisionStrategy,
} from '../schemas';

export interface AiLabState {
  batchResult: BatchAnalyzeResponse | null;
  isBatchRunning: boolean;
  compareResult: CompareProvidersResponse | null;
  isComparing: boolean;
  error: string | null;
}

export interface AiLabActions {
  runBatchUpload: (files: File[]) => Promise<void>;
  runBatchSamples: () => Promise<void>;
  compareProviders: (params: {
    file: File;
    providerA: VisionStrategy;
    providerB: VisionStrategy;
  }) => Promise<void>;
  clearResults: () => void;
}

export type AiLabStore = AiLabState & AiLabActions;

export const useAiLabStore = create<AiLabStore>()(
  subscribeWithSelector((set) => ({
    batchResult: null,
    isBatchRunning: false,
    compareResult: null,
    isComparing: false,
    error: null,

    runBatchUpload: async (files) => {
      if (files.length === 0) return;
      set({ isBatchRunning: true, error: null });
      try {
        const formData = new FormData();
        formData.append('use_samples', 'false');
        for (const f of files) {
          formData.append('files', f);
        }
        const res = await fetchJson('/api/inspect/batch', BatchAnalyzeResponseSchema, {
          method: 'POST',
          body: formData,
        });
        set({ batchResult: res, isBatchRunning: false });
      } catch (err) {
        set({
          isBatchRunning: false,
          error: err instanceof Error ? err.message : 'Gagal menjalankan batch analysis',
        });
      }
    },

    runBatchSamples: async () => {
      set({ isBatchRunning: true, error: null });
      try {
        const formData = new FormData();
        formData.append('use_samples', 'true');
        const res = await fetchJson('/api/inspect/batch', BatchAnalyzeResponseSchema, {
          method: 'POST',
          body: formData,
        });
        set({ batchResult: res, isBatchRunning: false });
      } catch (err) {
        set({
          isBatchRunning: false,
          error: err instanceof Error ? err.message : 'Gagal memproses sampel batch',
        });
      }
    },

    compareProviders: async ({ file, providerA, providerB }) => {
      set({ isComparing: true, error: null });
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('provider_a', providerA);
        formData.append('provider_b', providerB);
        const res = await fetchJson('/api/inspect/compare', CompareProvidersResponseSchema, {
          method: 'POST',
          body: formData,
        });
        set({ compareResult: res, isComparing: false });
      } catch (err) {
        set({
          isComparing: false,
          error: err instanceof Error ? err.message : 'Gagal membandingkan 2 provider',
        });
      }
    },

    clearResults: () => set({ batchResult: null, compareResult: null, error: null }),
  }))
);
