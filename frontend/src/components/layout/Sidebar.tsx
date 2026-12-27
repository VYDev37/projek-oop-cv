import { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Leaf,
  Moon,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  GeminiModelSchema,
  VisionStrategySchema,
  type GeminiModel,
  type VisionStrategy,
} from '../../schemas';
import {
  useAiLabStore,
  useCollectionStore,
  useConfigStore,
  useMonitoringStore,
} from '../../store';
import { StatusBadge } from '../common/StatusBadge';

export function Sidebar() {
  const sidebarOpen = useConfigStore((s) => s.sidebarOpen);
  const theme = useConfigStore((s) => s.theme);
  const geminiConnected = useConfigStore((s) => s.gemini_connected);
  const openaiConnected = useConfigStore((s) => s.openai_connected);
  const geminiKeyPreview = useConfigStore((s) => s.gemini_key_preview);
  const openaiKeyPreview = useConfigStore((s) => s.openai_key_preview);
  const geminiModel = useConfigStore((s) => s.gemini_model);
  const visionStrategy = useConfigStore((s) => s.vision_strategy);
  const activeStrategyClass = useConfigStore((s) => s.active_strategy_class);
  const confThreshold = useConfigStore((s) => s.conf_threshold);
  const lineRatio = useConfigStore((s) => s.line_ratio);
  const collectionCount = useConfigStore((s) => s.collection_count);
  const safeRatePercentage = useConfigStore((s) => s.safe_rate_percentage);
  const isSaving = useConfigStore((s) => s.isSaving);
  const toastMessage = useConfigStore((s) => s.toastMessage);
  const updateConfig = useConfigStore((s) => s.updateConfig);
  const resetSystem = useConfigStore((s) => s.resetSystem);
  const setTheme = useConfigStore((s) => s.setTheme);
  const toggleSidebar = useConfigStore((s) => s.toggleSidebar);
  const clearToast = useConfigStore((s) => s.clearToast);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [openAiKeyInput, setOpenAiKeyInput] = useState('');
  const [showOpenAiKey, setShowOpenAiKey] = useState(false);
  const [draftConf, setDraftConf] = useState<number | null>(null);
  const [draftLinePct, setDraftLinePct] = useState<number | null>(null);

  const displayedConf = draftConf ?? confThreshold;
  const displayedLinePct = draftLinePct ?? Math.round(lineRatio * 100);

  const commitConf = async () => {
    if (draftConf === null) return;
    const nextConf = draftConf;
    setDraftConf(null);
    if (nextConf !== confThreshold) {
      await updateConfig({ conf_threshold: nextConf });
    }
  };

  const commitLine = async () => {
    if (draftLinePct === null) return;
    const nextRatio = draftLinePct / 100;
    setDraftLinePct(null);
    if (Math.abs(nextRatio - lineRatio) > 0.001) {
      await updateConfig({ line_ratio: nextRatio });
    }
  };

  const handleSaveApiKey = async () => {
    await updateConfig({ gemini_api_key: apiKeyInput });
    setApiKeyInput('');
  };

  const handleSaveOpenAiKey = async () => {
    await updateConfig({ openai_api_key: openAiKeyInput });
    setOpenAiKeyInput('');
  };

  const handleResetAll = async () => {
    await resetSystem();
    useMonitoringStore.getState().resetLiveState();
    useAiLabStore.getState().clearResults();
    await Promise.all([
      useCollectionStore.getState().fetchStats(),
      useCollectionStore.getState().fetchCollection(),
    ]);
  };

  return (
    <>
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup panel kontrol"
          onClick={toggleSidebar}
          className="fixed inset-0 z-20 bg-black/35 backdrop-blur-[1px] lg:hidden"
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-line bg-card transition-transform duration-200 lg:static',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:hidden'
        )}
      >
<<<<<<< HEAD
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-on-accent shadow-xs">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ink">Panel Kontrol AI</h2>
              <p className="text-[11px] text-muted">ETLE Command • Tema Daun</p>
=======
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Panel Kontrol AI
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              ETLE Command Config
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleSidebar}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden dark:hover:bg-slate-800"
          aria-label="Tutup sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 text-sm">
        {toastMessage && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {toastMessage}
            </span>
            <button type="button" onClick={clearToast} className="opacity-70 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Google Gemini API */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <KeyRound className="h-3.5 w-3.5" />
              Google Gemini API
            </span>
            <StatusBadge
              label={geminiConnected ? 'Terhubung' : 'Mode Simulasi'}
              variant={geminiConnected ? 'success' : 'warning'}
            />
          </div>

          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  geminiConnected
                    ? geminiKeyPreview || '•••••••• (tersimpan)'
                    : 'Masukkan API Key...'
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-600"
                aria-label="Toggle API Key visibility"
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveApiKey()}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Simpan
            </button>
          </div>
          {geminiConnected && geminiKeyPreview && (
            <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              Key aktif: {geminiKeyPreview} • tersimpan di .env
            </p>
          )}

          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Pilihan Model Gemini
            </label>
            <select
              value={geminiModel}
              onChange={(e) => {
                const parsed = GeminiModelSchema.safeParse(e.target.value);
                if (parsed.success) {
                  void updateConfig({ gemini_model: parsed.data as GeminiModel });
                }
              }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
              <option value="gemini-3.6-flash">gemini-3.6-flash</option>
              <option value="gemini-3.8-flash">gemini-3.8-flash</option>
            </select>
          </div>
        </section>

        {/* OpenAI GPT-4o API (Opsional) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <KeyRound className="h-3.5 w-3.5" />
              OpenAI GPT-4o (Opsional)
            </span>
            <StatusBadge
              label={openaiConnected ? 'Terhubung' : 'Mode Simulasi'}
              variant={openaiConnected ? 'success' : 'warning'}
            />
          </div>

          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <input
                type={showOpenAiKey ? 'text' : 'password'}
                value={openAiKeyInput}
                onChange={(e) => setOpenAiKeyInput(e.target.value)}
                placeholder={
                  openaiConnected
                    ? openaiKeyPreview || '•••••••• (tersimpan)'
                    : 'sk-... (opsional)'
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setShowOpenAiKey((v) => !v)}
                className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-600"
                aria-label="Toggle OpenAI Key visibility"
              >
                {showOpenAiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveOpenAiKey()}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              Simpan
            </button>
          </div>
          {openaiConnected && openaiKeyPreview && (
            <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              Key aktif: {openaiKeyPreview} • tersimpan di .env
            </p>
          )}
        </section>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Strategy Pattern Selector */}
        <section className="space-y-3">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5" />
            Strategi Vision AI
          </span>
          <select
            value={visionStrategy}
            onChange={(e) => {
              const parsed = VisionStrategySchema.safeParse(e.target.value);
              if (parsed.success) {
                void updateConfig({ vision_strategy: parsed.data as VisionStrategy });
              }
            }}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="yolov8">YOLOv8 + EasyOCR (Local CV)</option>
            <option value="gemini">Google Gemini Vision (Cloud)</option>
            <option value="gpt4">OpenAI GPT-4o Vision (Cloud / Simulasi)</option>
            <option value="mock">Mock Vision Engine (Offline)</option>
          </select>
          <div className="flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800 dark:bg-blue-950/40 dark:text-blue-300">
            <span className="flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5" />
              Strategi Aktif
            </span>
            <code className="font-mono text-[11px] font-semibold">{activeStrategyClass}</code>
          </div>
        </section>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Parameter Computer Vision */}
        <section className="space-y-4">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Sliders className="h-3.5 w-3.5" />
            Parameter Computer Vision
          </span>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">YOLO Confidence</span>
              <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                {displayedConf.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.9}
              step={0.05}
              value={displayedConf}
              onChange={(e) => setDraftConf(Number.parseFloat(e.target.value))}
              onPointerUp={() => void commitConf()}
              onKeyUp={() => void commitConf()}
              onBlur={() => void commitConf()}
              className="w-full accent-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">Garis Hitung Virtual</span>
              <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                {displayedLinePct}%
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={90}
              step={5}
              value={displayedLinePct}
              onChange={(e) => setDraftLinePct(Number.parseInt(e.target.value, 10))}
              onPointerUp={() => void commitLine()}
              onKeyUp={() => void commitLine()}
              onBlur={() => void commitLine()}
              className="w-full accent-blue-600"
            />
          </div>
        </section>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Status Koleksi Foto */}
        <section className="space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Status Koleksi Foto
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Foto</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                {collectionCount}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Tertib / Safe</p>
              <p className="mt-0.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {safeRatePercentage}%
              </p>
>>>>>>> origin/master
            </div>
          </div>
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-subtle hover:text-ink lg:hidden"
            aria-label="Tutup sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-sm">
          {toastMessage && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-good-line bg-good-soft px-3 py-2 text-xs text-good">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {toastMessage}
              </span>
              <button type="button" onClick={clearToast} className="opacity-70 hover:opacity-100">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Mode Terang / Malam */}
          <section className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wider text-muted">
              Mode Tampilan
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={theme === 'light'}
                onClick={() => setTheme('light')}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  theme === 'light'
                    ? 'border-accent bg-accent text-on-accent'
                    : 'border-line bg-card text-ink hover:bg-subtle'
                )}
              >
                <Sun className="h-3.5 w-3.5" />
                Terang
              </button>
              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() => setTheme('dark')}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  theme === 'dark'
                    ? 'border-accent bg-accent text-on-accent'
                    : 'border-line bg-card text-ink hover:bg-subtle'
                )}
              >
                <Moon className="h-3.5 w-3.5" />
                Malam
              </button>
            </div>
          </section>

          <hr className="border-line" />

          {/* Google Gemini API */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <KeyRound className="h-3.5 w-3.5" />
                Google Gemini API
              </span>
              <StatusBadge
                label={geminiConnected ? 'Terhubung' : 'Mode Simulasi'}
                variant={geminiConnected ? 'success' : 'warning'}
              />
            </div>

            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder={geminiConnected ? '•••••••• (tersimpan)' : 'Masukkan API Key...'}
                  className="w-full rounded-lg border border-line bg-canvas py-1.5 pr-8 pl-3 text-xs text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute inset-y-0 right-2 flex items-center text-muted hover:text-ink"
                  aria-label="Toggle API Key visibility"
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSaveApiKey()}
                className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50"
              >
                Simpan
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-muted">
                Pilihan Model Gemini
              </label>
              <select
                value={geminiModel}
                onChange={(e) => {
                  const parsed = GeminiModelSchema.safeParse(e.target.value);
                  if (parsed.success) {
                    void updateConfig({ gemini_model: parsed.data as GeminiModel });
                  }
                }}
                className="w-full rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
                <option value="gemini-3.6-flash">gemini-3.6-flash</option>
                <option value="gemini-3.8-flash">gemini-3.8-flash</option>
              </select>
            </div>
          </section>

          {/* OpenAI GPT-4o API (Opsional) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <KeyRound className="h-3.5 w-3.5" />
                OpenAI GPT-4o (Opsional)
              </span>
              <StatusBadge
                label={openaiConnected ? 'Terhubung' : 'Mode Simulasi'}
                variant={openaiConnected ? 'success' : 'warning'}
              />
            </div>

            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <input
                  type={showOpenAiKey ? 'text' : 'password'}
                  value={openAiKeyInput}
                  onChange={(e) => setOpenAiKeyInput(e.target.value)}
                  placeholder={openaiConnected ? '•••••••• (tersimpan)' : 'sk-... (opsional)'}
                  className="w-full rounded-lg border border-line bg-canvas py-1.5 pr-8 pl-3 text-xs text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowOpenAiKey((v) => !v)}
                  className="absolute inset-y-0 right-2 flex items-center text-muted hover:text-ink"
                  aria-label="Toggle OpenAI Key visibility"
                >
                  {showOpenAiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSaveOpenAiKey()}
                className="rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-subtle disabled:opacity-50"
              >
                Simpan
              </button>
            </div>
          </section>

          <hr className="border-line" />

          {/* Strategy Pattern Selector */}
          <section className="space-y-3">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
              <Sparkles className="h-3.5 w-3.5" />
              Strategi Vision AI
            </span>
            <select
              value={visionStrategy}
              onChange={(e) => {
                const parsed = VisionStrategySchema.safeParse(e.target.value);
                if (parsed.success) {
                  void updateConfig({ vision_strategy: parsed.data as VisionStrategy });
                }
              }}
              className="w-full rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="yolov8">YOLOv8 + EasyOCR (Local CV)</option>
              <option value="gemini">Google Gemini Vision (Cloud)</option>
              <option value="gpt4">OpenAI GPT-4o Vision (Cloud / Simulasi)</option>
              <option value="mock">Mock Vision Engine (Offline)</option>
            </select>
            <div className="flex items-center justify-between rounded-lg border border-line bg-accent-soft px-3 py-2 text-xs text-accent">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" />
                Strategi Aktif
              </span>
              <code className="font-mono text-[11px] font-semibold">{activeStrategyClass}</code>
            </div>
          </section>

          <hr className="border-line" />

          {/* Parameter Computer Vision */}
          <section className="space-y-4">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
              <Sliders className="h-3.5 w-3.5" />
              Parameter Computer Vision
            </span>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted">YOLO Confidence</span>
                <span className="font-mono font-semibold text-accent">
                  {displayedConf.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={displayedConf}
                onChange={(e) => setDraftConf(Number.parseFloat(e.target.value))}
                onPointerUp={() => void commitConf()}
                onKeyUp={() => void commitConf()}
                onBlur={() => void commitConf()}
                className="w-full accent-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted">Garis Hitung Virtual</span>
                <span className="font-mono font-semibold text-accent">
                  {displayedLinePct}%
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={90}
                step={5}
                value={displayedLinePct}
                onChange={(e) => setDraftLinePct(Number.parseInt(e.target.value, 10))}
                onPointerUp={() => void commitLine()}
                onKeyUp={() => void commitLine()}
                onBlur={() => void commitLine()}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          </section>

          <hr className="border-line" />

          {/* Status Koleksi Foto */}
          <section className="space-y-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              Status Koleksi Foto
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-line bg-canvas p-2.5">
                <p className="text-[11px] text-muted">Total Foto</p>
                <p className="mt-0.5 text-lg font-bold text-ink">{collectionCount}</p>
              </div>
              <div className="rounded-lg border border-line bg-canvas p-2.5">
                <p className="text-[11px] text-muted">Tertib / Safe</p>
                <p className="mt-0.5 text-lg font-bold text-good">{safeRatePercentage}%</p>
              </div>
            </div>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleResetAll()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-card px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-subtle disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Penghitung & Koleksi
            </button>
          </section>
        </div>
      </aside>
    </>
  );
}
