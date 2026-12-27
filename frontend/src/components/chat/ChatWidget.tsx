import { useEffect, useRef, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Database,
  ExternalLink,
  Globe,
  MessageSquareText,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { panelSlideVariants } from '../../lib/motion';
import { useChatStore, useConfigStore } from '../../store';
import { StatusBadge } from '../common/StatusBadge';
import { MessageContent } from './MessageContent';

const QUICK_PROMPTS = [
  'Apa sanksi tidak memakai helm SNI?',
  'Ringkasan pelanggaran di sistem saat ini?',
  'Bagaimana alur validasi STNK dan konfirmasi tilang?',
] as const;

function isSafeHttpUrl(uri?: string | null): uri is string {
  return typeof uri === 'string' && /^https?:\/\//i.test(uri.trim());
}

export function ChatWidget() {
  const isOpen = useChatStore((s) => s.isOpen);
  const messages = useChatStore((s) => s.messages);
  const draft = useChatStore((s) => s.draft);
  const isSending = useChatStore((s) => s.isSending);
  const error = useChatStore((s) => s.error);
  const toggleOpen = useChatStore((s) => s.toggleOpen);
  const setOpen = useChatStore((s) => s.setOpen);
  const setDraft = useChatStore((s) => s.setDraft);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const clearMessages = useChatStore((s) => s.clearMessages);
  const clearError = useChatStore((s) => s.clearError);

  const geminiConnected = useConfigStore((s) => s.gemini_connected);
  const openaiConnected = useConfigStore((s) => s.openai_connected);
  const geminiModel = useConfigStore((s) => s.gemini_model);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [isOpen, messages.length, isSending]);

  const activeProviderBadge = geminiConnected
    ? { label: 'Gemini + Search', variant: 'success' as const, sub: geminiModel }
    : openaiConnected
      ? { label: 'OpenAI GPT-4o', variant: 'info' as const, sub: 'RAG Lokal' }
      : { label: 'Mode Simulasi', variant: 'warning' as const, sub: 'RAG Lokal' };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (draft.trim() && !isSending) {
        void sendMessage();
      }
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.section
            key="etle-chat-panel"
            role="dialog"
            aria-label="Asisten Aturan & ETLE"
            variants={panelSlideVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-x-4 bottom-20 z-40 flex max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:inset-auto sm:right-5 sm:bottom-20 sm:w-[410px] dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/95">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                    Asisten Aturan & ETLE
                  </h2>
                  <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {activeProviderBadge.sub}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <StatusBadge
                  label={activeProviderBadge.label}
                  variant={activeProviderBadge.variant}
                  className="px-2 py-0.5 text-[10px]"
                />
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={clearMessages}
                    aria-label="Reset percakapan"
                    title="Reset percakapan"
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup asisten chat"
                  title="Tutup"
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Message Area */}
            <div
              ref={scrollRef}
              aria-live="polite"
              className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5 text-sm"
            >
              {messages.length === 0 ? (
                <div className="space-y-3 py-2">
                  <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 p-3 text-xs text-slate-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-300">
                    <p className="mb-1 flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Fokus Guardrail Modul ETLE
                    </p>
                    <p className="leading-relaxed">
                      Tanyakan seputar pelanggaran lalu lintas, pasal/denda UU LLAJ, validasi SIM/STNK,
                      SOP penindakan, atau statistik data di sistem ini.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Contoh Pertanyaan
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          disabled={isSending}
                          onClick={() => void sendMessage(prompt)}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/60 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:bg-slate-800"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={cn('flex flex-col gap-1', isUser ? 'items-end' : 'items-start')}
                    >
                      <div
                        className={cn(
                          'max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-2xs',
                          isUser
                            ? 'rounded-br-sm bg-blue-600 text-white'
                            : msg.guardrail_blocked
                              ? 'rounded-bl-sm border border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100'
                              : 'rounded-bl-sm border border-slate-200/80 bg-slate-100 text-slate-900 dark:border-slate-700/70 dark:bg-slate-800 dark:text-slate-100'
                        )}
                      >
                        {!isUser && msg.guardrail_blocked && (
                          <div className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                            Di luar cakupan modul
                          </div>
                        )}

                        {isUser ? (
                          <p className="whitespace-pre-wrap text-xs leading-relaxed sm:text-[13px]">
                            {msg.content}
                          </p>
                        ) : (
                          <MessageContent content={msg.content} />
                        )}

                        {!isUser && msg.notice && (
                          <p className="mt-2 border-t border-slate-200/70 pt-1.5 text-[10px] text-slate-500 dark:border-slate-700/70 dark:text-slate-400">
                            {msg.notice}
                          </p>
                        )}

                        {!isUser && msg.sources && msg.sources.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1 border-t border-slate-200/70 pt-2 dark:border-slate-700/70">
                            {msg.sources.slice(0, 4).map((src, idx) =>
                              isSafeHttpUrl(src.uri) ? (
                                <a
                                  key={`${src.uri}-${idx}`}
                                  href={src.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-800/60 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-slate-800"
                                >
                                  <Globe className="h-2.5 w-2.5 shrink-0" />
                                  <span className="max-w-[140px] truncate">{src.title}</span>
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                </a>
                              ) : (
                                <button
                                  key={`${src.title}-${idx}`}
                                  type="button"
                                  disabled={isSending}
                                  title={`Tanyakan tentang ${src.title}`}
                                  onClick={() => {
                                    const followUp =
                                      src.source_type === 'database'
                                        ? 'Tampilkan ringkasan data pelanggaran dan validasi dokumen di sistem saat ini'
                                        : `Jelaskan lebih detail tentang ${src.title}`;
                                    void sendMessage(followUp);
                                  }}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white/80 px-1.5 py-0.5 text-[10px] text-slate-600 transition-colors hover:border-blue-400 hover:bg-blue-50/70 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-300"
                                >
                                  <Database className="h-2.5 w-2.5 shrink-0" />
                                  <span className="max-w-[150px] truncate">{src.title}</span>
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 px-1 text-[10px] text-slate-400">
                        <span>{msg.timestamp}</span>
                        {!isUser && msg.provider && (
                          <>
                            <span>•</span>
                            <span>
                              {msg.provider}
                              {msg.grounded_with_search ? ' (Google Search)' : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {isSending && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-bl-sm border border-slate-200/80 bg-slate-100 px-3.5 py-2.5 text-xs text-slate-500 dark:border-slate-700/70 dark:bg-slate-800 dark:text-slate-400">
                    Memeriksa aturan & data modul...
                  </div>
                </div>
              )}
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                <span className="truncate">{error}</span>
                <button
                  type="button"
                  onClick={clearError}
                  aria-label="Tutup pesan error"
                  className="shrink-0 opacity-70 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim() && !isSending) {
                  void sendMessage();
                }
              }}
              className="border-t border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-end gap-2">
                <textarea
                  rows={1}
                  value={draft}
                  maxLength={1000}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Tanya aturan, pasal, atau data pelanggaran..."
                  aria-label="Tanyakan aturan atau pelanggaran lalu lintas"
                  className="max-h-24 min-h-[40px] flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || isSending}
                  aria-label="Kirim pertanyaan"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              {draft.length > 800 && (
                <p className="mt-1 text-right font-mono text-[10px] text-slate-400">
                  {draft.length}/1000
                </p>
              )}
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={isOpen ? 'Tutup asisten aturan & ETLE' : 'Buka asisten aturan & ETLE'}
        aria-expanded={isOpen}
        className="fixed right-5 bottom-5 z-40 flex h-12 min-w-[48px] items-center gap-2 rounded-full bg-blue-600 px-4 text-white shadow-lg transition-all hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950"
      >
        {isOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageSquareText className="h-5 w-5" />
        )}
        <span className="hidden text-xs font-semibold sm:inline">
          Asisten ETLE
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'h-2 w-2 rounded-full',
            geminiConnected
              ? 'bg-emerald-300'
              : openaiConnected
                ? 'bg-sky-200'
                : 'bg-amber-300'
          )}
        />
      </button>
    </>
  );
}

