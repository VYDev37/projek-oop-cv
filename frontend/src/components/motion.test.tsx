import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { MetricCard } from './common/MetricCard';
import { Header } from './layout/Header';
import { ViolationsTab } from './violations/ViolationsTab';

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

describe('Motion UI Components', () => {
  it('renders MetricCard inside MotionConfig with preserved light/dark left accent border', () => {
    const { container } = render(
      <MotionConfig reducedMotion="user">
        <MetricCard label="Total Kendaraan" value={42} accent="leaf" />
      </MotionConfig>
    );

    expect(screen.getByText('Total Kendaraan')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
    const card = container.firstElementChild as HTMLElement;
    expect(card.className).toContain('border-l-accent');
    expect(card.className).toContain('border-y-line');
    expect(card.className).toContain('border-r-line');
    expect(card.className).not.toContain('dark:border-slate-800');
  });

  it('renders Header with 4 tabs and switches active tab cleanly', () => {
    const onTabChange = vi.fn();
    render(
      <MotionConfig reducedMotion="user">
        <Header activeTab="monitoring" onTabChange={onTabChange} />
      </MotionConfig>
    );

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');

    fireEvent.click(tabs[1]!);
    expect(onTabChange).toHaveBeenCalledWith('violations');
  });

  it('toggles ForensicDetailPanel open and closed in ViolationsTab', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          items: [
            {
              id: 77,
              timestamp: '2026-12-18 12:00:00',
              track_id: 9,
              vehicle_type: 'motorcycle',
              license_plate: 'B 7777 EFG',
              violation_type: 'TANPA_HELM',
              helmet_status: 'TIDAK_PAKAI',
              gemini_confidence: 0.94,
              severity: 'HIGH',
              status_tilang: 'TERKONFIRMASI_TILANG',
              rider_image_url: null,
              plate_image_url: null,
              gemini_safety_validation: { is_helmet_present: false },
            },
          ],
          total: 1,
        }),
      })
    );

    render(
      <MotionConfig reducedMotion="user">
        <ViolationsTab />
      </MotionConfig>
    );

    await waitFor(() => {
      expect(screen.getByText('Peninjauan Bukti Forensik Pelanggaran #77')).toBeTruthy();
    });

    const closeBtn = screen.getByLabelText('Tutup panel bukti forensik');
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByText('Peninjauan Bukti Forensik Pelanggaran #77')).toBeNull();
    });
  });
});
