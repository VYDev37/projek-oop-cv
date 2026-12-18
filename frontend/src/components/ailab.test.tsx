import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AiLabTab } from './ailab/AiLabTab';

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

describe('AiLabTab', () => {
  it('renders Batch Analysis and Provider Comparison panels and runs batch samples', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url === '/api/inspect/batch') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            processed_count: 2,
            requested_count: 2,
            strategy_class: 'MockVisionClient',
            items: [
              {
                caption: 'Pemandangan pantai',
                tags: ['alam', 'pantai'],
                objects: ['pantai'],
                kategori: 'Alam',
                is_safe: true,
                colors: ['Biru'],
                ocr_text: '',
                provider: 'MockVisionClient',
                image_path: '',
                timestamp: '2026-12-18 18:00:00',
                processing_time_ms: 4,
                annotated_image_path: '',
              },
            ],
            moderation_report: {
              total_photos: 2,
              safe_count: 2,
              unsafe_count: 0,
              safe_rate_percentage: 100,
              status: 'BERSIH',
            },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          gemini_connected: false,
          openai_connected: false,
          gemini_model: 'gemini-3.1-flash-lite',
          vision_strategy: 'mock',
          active_strategy_class: 'MockVisionClient',
          conf_threshold: 0.25,
          line_ratio: 0.65,
          collection_count: 2,
          safe_rate_percentage: 100,
          total_vehicles: 0,
          total_violations: 0,
          violations_by_type: {},
          vehicles_by_type: {},
          compliance_rate: 100,
          detector_total_counted: 0,
          recent_alerts_count: 0,
          moderation_report: {
            total_photos: 2,
            safe_count: 2,
            unsafe_count: 0,
            safe_rate_percentage: 100,
            status: 'BERSIH',
          },
        }),
      };
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <MotionConfig reducedMotion="user">
        <AiLabTab />
      </MotionConfig>
    );

    expect(screen.getByText('Batch Analysis (Multi-Foto)')).toBeTruthy();
    expect(screen.getByText('Komparasi 2 Provider Vision AI')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Analisis Semua Sampel/i }));

    await waitFor(() => {
      expect(screen.getByText('Pemandangan pantai')).toBeTruthy();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/inspect/batch',
      expect.objectContaining({ method: 'POST' })
    );
  });
});
