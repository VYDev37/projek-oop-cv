import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { downloadFile, fetchJson } from '../lib/apiClient';
import { ViolationsResponseSchema, type ViolationRecord } from '../schemas';

export interface ViolationsState {
  items: ViolationRecord[];
  selectedId: number | null;
  isLoading: boolean;
  isExporting: boolean;
  error: string | null;
}

export interface ViolationsActions {
  fetchViolations: (limit?: number) => Promise<void>;
  selectViolation: (id: number | null) => void;
  exportCsv: () => Promise<void>;
  exportExcel: () => Promise<void>;
}

export type ViolationsStore = ViolationsState & ViolationsActions;

export const useViolationsStore = create<ViolationsStore>()(
  subscribeWithSelector((set) => ({
    items: [],
    selectedId: null,
    isLoading: false,
    isExporting: false,
    error: null,

    fetchViolations: async (limit = 100) => {
      set({ isLoading: true, error: null });
      try {
        const res = await fetchJson(
          `/api/violations?limit=${limit}`,
          ViolationsResponseSchema
        );
        set((state) => ({
          items: res.items,
          selectedId:
            state.selectedId && res.items.some((i) => i.id === state.selectedId)
              ? state.selectedId
              : (res.items[0]?.id ?? null),
          isLoading: false,
        }));
      } catch (err) {
        set({
          isLoading: false,
          error: err instanceof Error ? err.message : 'Gagal memuat data pelanggaran',
        });
      }
    },

    selectViolation: (selectedId) => set({ selectedId }),

    exportCsv: async () => {
      set({ isExporting: true, error: null });
      try {
        await downloadFile('/api/violations/export/csv', 'laporan_pelanggaran.csv');
        set({ isExporting: false });
      } catch (err) {
        set({
          isExporting: false,
          error: err instanceof Error ? err.message : 'Gagal mengekspor CSV',
        });
      }
    },

    exportExcel: async () => {
      set({ isExporting: true, error: null });
      try {
        await downloadFile('/api/violations/export/excel', 'laporan_lalu_lintas.xlsx');
        set({ isExporting: false });
      } catch (err) {
        set({
          isExporting: false,
          error: err instanceof Error ? err.message : 'Gagal mengekspor Excel',
        });
      }
    },
  }))
);
