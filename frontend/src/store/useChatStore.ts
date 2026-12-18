import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { fetchJson } from '../lib/apiClient';
import {
  ChatRequestSchema,
  ChatResponseSchema,
  type ChatHistoryItem,
  type ChatMessage,
} from '../schemas';

export interface ChatState {
  isOpen: boolean;
  messages: ChatMessage[];
  draft: string;
  isSending: boolean;
  error: string | null;
}

export interface ChatActions {
  toggleOpen: () => void;
  setOpen: (open: boolean) => void;
  setDraft: (draft: string) => void;
  sendMessage: (rawMessage?: string) => Promise<void>;
  clearMessages: () => void;
  clearError: () => void;
}

export type ChatStore = ChatState & ChatActions;

function createMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function nowLabel(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const useChatStore = create<ChatStore>()(
  subscribeWithSelector((set, get) => ({
    isOpen: false,
    messages: [],
    draft: '',
    isSending: false,
    error: null,

    toggleOpen: () => set((state) => ({ isOpen: !state.isOpen })),
    setOpen: (open) => set({ isOpen: open }),
    setDraft: (draft) => set({ draft }),
    clearError: () => set({ error: null }),
    clearMessages: () => set({ messages: [], error: null }),

    sendMessage: async (rawMessage) => {
      if (get().isSending) return;

      const candidate = rawMessage ?? get().draft;
      const historyPayload: ChatHistoryItem[] = get()
        .messages.slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const parsed = ChatRequestSchema.safeParse({
        message: candidate,
        history: historyPayload,
      });

      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]?.message ?? 'Pertanyaan tidak valid';
        set({ error: firstIssue });
        return;
      }

      const userMessage: ChatMessage = {
        id: createMessageId(),
        role: 'user',
        content: parsed.data.message,
        timestamp: nowLabel(),
      };

      set((state) => ({
        messages: [...state.messages, userMessage],
        draft: rawMessage === undefined ? '' : state.draft,
        isSending: true,
        error: null,
      }));

      try {
        const response = await fetchJson('/api/chat', ChatResponseSchema, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        });

        const assistantMessage: ChatMessage = {
          id: createMessageId(),
          role: 'assistant',
          content: response.reply,
          timestamp: nowLabel(),
          provider: response.provider,
          model: response.model,
          grounded_with_search: response.grounded_with_search,
          guardrail_blocked: response.guardrail_blocked,
          sources: response.sources,
          notice: response.notice,
        };

        set((state) => ({
          messages: [...state.messages, assistantMessage],
          isSending: false,
        }));
      } catch (err) {
        set({
          isSending: false,
          error: err instanceof Error ? err.message : 'Gagal menghubungi asisten AI',
        });
      }
    },
  }))
);

