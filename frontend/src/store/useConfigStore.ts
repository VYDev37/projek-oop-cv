import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { fetchJson } from '../lib/apiClient';
import {
  AppConfigSchema,
  ResetResponseSchema,
  type AppConfig,
  type ConfigUpdate,
  type VisionStrategy,
} from '../schemas';

export type ThemeMode = 'light' | 'dark';

export interface ConfigState extends AppConfig {
  theme: ThemeMode;
  sidebarOpen: boolean;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  toastMessage: string | null;
}

export interface ConfigActions {
  fetchConfig: () => Promise<void>;
  updateConfig: (patch: ConfigUpdate) => Promise<void>;
  resetSystem: () => Promise<void>;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  clearToast: () => void;
}

export type ConfigStore = ConfigState & ConfigActions;

function getInitialTheme(): ThemeMode {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem('etle-theme');
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  }
  return 'light';
}

export const useConfigStore = create<ConfigStore>()(
  subscribeWithSelector((set) => ({
    gemini_connected: false,
    openai_connected: false,
    gemini_key_preview: '',
    openai_key_preview: '',
    gemini_model: 'gemini-3.1-flash-lite',
    vision_strategy: 'yolov8' as VisionStrategy,
    active_strategy_class: 'YOLOv8VisionClient',
    conf_threshold: 0.25,
    line_ratio: 0.65,
    collection_count: 0,
    safe_rate_percentage: 100,
    theme: getInitialTheme(),
    sidebarOpen: true,
    isLoading: false,
    isSaving: false,
    error: null,
    toastMessage: null,

    fetchConfig: async () => {
      set({ isLoading: true, error: null });
      try {
        const data = await fetchJson('/api/config', AppConfigSchema);
        set({ ...data, isLoading: false });
      } catch (err) {
        set({
          isLoading: false,
          error: err instanceof Error ? err.message : 'Gagal memuat konfigurasi',
        });
      }
    },

    updateConfig: async (patch) => {
      set({ isSaving: true, error: null });
      try {
        const data = await fetchJson('/api/config', AppConfigSchema, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        set({ ...data, isSaving: false });
      } catch (err) {
        set({
          isSaving: false,
          error: err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi',
        });
      }
    },

    resetSystem: async () => {
      set({ isSaving: true, error: null });
      try {
        const res = await fetchJson('/api/reset', ResetResponseSchema, {
          method: 'POST',
        });
        set({
          ...res.config,
          isSaving: false,
          toastMessage: 'Penghitung dan koleksi berhasil di-reset!',
        });
      } catch (err) {
        set({
          isSaving: false,
          error: err instanceof Error ? err.message : 'Gagal mereset sistem',
        });
      }
    },

    toggleTheme: () => {
      set((state) => {
        const next: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('etle-theme', next);
        }
        return { theme: next };
      });
    },

    setTheme: (next) => {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('etle-theme', next);
      }
      set({ theme: next });
    },

    toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

    clearToast: () => set({ toastMessage: null }),
  }))
);
