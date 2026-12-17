import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { fetchJson } from '../lib/apiClient';
import {
  DocumentVerifyResponseSchema,
  type DocumentSource,
  type DocumentVerifyResponse,
} from '../schemas';

export interface DocumentState {
  docSource: DocumentSource;
  result: DocumentVerifyResponse | null;
  isVerifying: boolean;
  error: string | null;
}

export interface DocumentActions {
  setDocSource: (source: DocumentSource) => void;
  verifyDocument: (params: {
    source: DocumentSource;
    target_plate: string;
    file?: File | null;
  }) => Promise<void>;
  clearResult: () => void;
}

export type DocumentStore = DocumentState & DocumentActions;

export const useDocumentStore = create<DocumentStore>()(
  subscribeWithSelector((set) => ({
    docSource: 'sample_match',
    result: null,
    isVerifying: false,
    error: null,

    setDocSource: (docSource) => set({ docSource, error: null }),

    verifyDocument: async ({ source, target_plate, file }) => {
      set({ isVerifying: true, error: null });
      try {
        const formData = new FormData();
        formData.append('source', source);
        formData.append('target_plate', target_plate);
        if (source === 'upload' && file) {
          formData.append('file', file);
        }

        const res = await fetchJson('/api/documents/verify', DocumentVerifyResponseSchema, {
          method: 'POST',
          body: formData,
        });
        set({ result: res, isVerifying: false });
      } catch (err) {
        set({
          isVerifying: false,
          error: err instanceof Error ? err.message : 'Gagal memverifikasi dokumen',
        });
      }
    },

    clearResult: () => set({ result: null, error: null }),
  }))
);
