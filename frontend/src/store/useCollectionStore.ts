import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { downloadFile, fetchJson } from '../lib/apiClient';
import {
  CollectionResponseSchema,
  SystemStatsSchema,
  type ModerationReport,
  type PhotoAnalysisResult,
  type PopularTag,
  type SystemStats,
} from '../schemas';

export interface CollectionState {
  stats: SystemStats | null;
  photos: PhotoAnalysisResult[];
  popularTags: PopularTag[];
  moderationReport: ModerationReport | null;
  searchTag: string;
  selectedCategory: string;
  isLoading: boolean;
  error: string | null;
}

export interface CollectionActions {
  fetchStats: () => Promise<void>;
  fetchCollection: (tag?: string, kategori?: string) => Promise<void>;
  setSearchTag: (tag: string) => void;
  setSelectedCategory: (kategori: string) => void;
  exportCollectionCsv: () => Promise<void>;
}

export type CollectionStore = CollectionState & CollectionActions;

export const useCollectionStore = create<CollectionStore>()(
  subscribeWithSelector((set, get) => ({
    stats: null,
    photos: [],
    popularTags: [],
    moderationReport: null,
    searchTag: '',
    selectedCategory: 'Semua Kategori',
    isLoading: false,
    error: null,

    fetchStats: async () => {
      try {
        const stats = await fetchJson('/api/stats', SystemStatsSchema);
        set({ stats, moderationReport: stats.moderation_report });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Gagal memuat statistik sistem',
        });
      }
    },

    fetchCollection: async (tagArg, kategoriArg) => {
      const tag = tagArg ?? get().searchTag;
      const kategori = kategoriArg ?? get().selectedCategory;
      set({ isLoading: true, error: null });
      try {
        const params = new URLSearchParams();
        if (tag.trim()) params.set('tag', tag.trim());
        if (kategori && kategori !== 'Semua Kategori') params.set('kategori', kategori);
        const qs = params.toString();
        const url = qs ? `/api/collection?${qs}` : '/api/collection';
        const res = await fetchJson(url, CollectionResponseSchema);
        set({
          photos: res.items,
          popularTags: res.popular_tags,
          moderationReport: res.moderation_report,
          isLoading: false,
        });
      } catch (err) {
        set({
          isLoading: false,
          error: err instanceof Error ? err.message : 'Gagal memuat galeri koleksi',
        });
      }
    },

    setSearchTag: (searchTag) => set({ searchTag }),
    setSelectedCategory: (selectedCategory) => set({ selectedCategory }),

    exportCollectionCsv: async () => {
      set({ error: null });
      try {
        await downloadFile('/api/collection/export/csv', 'koleksi_export.csv');
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Gagal mengekspor koleksi CSV',
        });
      }
    },
  }))
);
