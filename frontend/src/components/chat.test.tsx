import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatWidget } from './chat/ChatWidget';
import { useChatStore, useConfigStore } from '../store';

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

beforeEach(() => {
  useChatStore.setState({
    isOpen: false,
    messages: [],
    draft: '',
    isSending: false,
    error: null,
  });
  useConfigStore.setState({
    gemini_connected: false,
    openai_connected: false,
    gemini_model: 'gemini-3.1-flash-lite',
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ChatWidget', () => {
  it('toggles open, reflects active provider badge, and sends quick prompt', async () => {
    useConfigStore.setState({
      gemini_connected: true,
      gemini_model: 'gemini-3.1-flash-lite',
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        reply: 'Sesuai **Pasal 291 UU LLAJ**, pengendara wajib helm SNI.',
        provider: 'Gemini',
        model: 'gemini-3.1-flash-lite',
        grounded_with_search: true,
        guardrail_blocked: false,
        sources: [
          {
            title: 'UU LLAJ Pasal 291',
            uri: 'https://example.go.id/pasal-291',
            source_type: 'web',
          },
        ],
        context_used: ['kb:helm_sni'],
        notice: null,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MotionConfig reducedMotion="user">
        <ChatWidget />
      </MotionConfig>
    );

    fireEvent.click(screen.getByRole('button', { name: /buka asisten aturan & etle/i }));

    expect(screen.getByText('Asisten Aturan & ETLE')).toBeTruthy();
    expect(screen.getByText('Gemini + Search')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /apa sanksi tidak memakai helm sni\?/i }));

    await waitFor(() => {
      expect(screen.getByText('UU LLAJ Pasal 291')).toBeTruthy();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/chat',
      expect.objectContaining({ method: 'POST' })
    );
    expect(screen.getByText(/Pasal 291 UU LLAJ/i)).toBeTruthy();
  });

  it('renders guardrail warning badge when response is out of scope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          reply: 'Maaf, pertanyaan di luar cakupan modul ETLE.',
          provider: 'Guardrail',
          model: 'topic-filter',
          grounded_with_search: false,
          guardrail_blocked: true,
          sources: [],
          context_used: ['guardrail:layer1_precheck'],
          notice: null,
        }),
      })
    );

    render(
      <MotionConfig reducedMotion="user">
        <ChatWidget />
      </MotionConfig>
    );

    fireEvent.click(screen.getByRole('button', { name: /buka asisten aturan & etle/i }));

    const input = screen.getByLabelText(/tanyakan aturan atau pelanggaran lalu lintas/i);
    fireEvent.change(input, { target: { value: 'Resep nasi goreng' } });
    fireEvent.click(screen.getByRole('button', { name: /kirim pertanyaan/i }));

    await waitFor(() => {
      expect(screen.getByText('Di luar cakupan modul')).toBeTruthy();
    });
  });
});

