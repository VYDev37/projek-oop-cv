import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DocumentUploadForm } from './documents/DocumentUploadForm';
import { CollectionGallery } from './statistics/CollectionGallery';

beforeAll(() => {
  if (typeof window !== 'undefined' && !window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('DocumentUploadForm & CollectionGallery', () => {
  it('validates short target_plate and missing uploaded file in DocumentUploadForm', async () => {
    render(
      <MotionConfig reducedMotion="user">
        <DocumentUploadForm />
      </MotionConfig>
    );

    const plateInput = screen.getByPlaceholderText('Contoh: B 1234 ABC');
    fireEvent.change(plateInput, { target: { value: 'AB' } });

    const submitBtn = screen.getByRole('button', { name: /Verifikasi Keabsahan Dokumen/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Nomor plat minimal 3 karakter')).toBeTruthy();
    });

    fireEvent.change(plateInput, { target: { value: 'B 1234 ABC' } });
    fireEvent.click(screen.getByRole('button', { name: 'Unggah Gambar Dokumen' }));
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText('Silakan unggah foto SIM atau STNK terlebih dahulu.')
      ).toBeTruthy();
    });
  });

  it('renders popular tags and updates search input when clicked in CollectionGallery', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          items: [
            {
              caption: 'Motor tanpa helm terdeteksi',
              tags: ['etle', 'motorcycle'],
              objects: ['motorcycle'],
              kategori: 'Pelanggaran Helm / Keselamatan',
              is_safe: false,
              colors: ['Hitam'],
              ocr_text: 'B 1234 ABC',
              provider: 'MockVisionClient',
              image_path: '',
              timestamp: '2026-12-18 17:00:00',
              processing_time_ms: 12,
              annotated_image_path: '',
              image_url: null,
              annotated_image_url: null,
            },
          ],
          total: 1,
          popular_tags: [{ tag: 'etle', count: 3 }],
          moderation_report: {
            total_photos: 1,
            safe_count: 0,
            unsafe_count: 1,
            safe_rate_percentage: 0,
            status: 'PERHATIAN: 1 foto melanggar panduan',
          },
        }),
      })
    );

    render(
      <MotionConfig reducedMotion="user">
        <CollectionGallery />
      </MotionConfig>
    );

    const tagBtn = await screen.findByRole('button', { name: '#etle (3)' });
    fireEvent.click(tagBtn);

    const searchInput = screen.getByPlaceholderText(
      /Cari berdasarkan tag/i
    ) as HTMLInputElement;
    expect(searchInput.value).toBe('etle');
  });
});
