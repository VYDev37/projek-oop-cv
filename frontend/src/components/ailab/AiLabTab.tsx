import { useAiLabStore } from '../../store';
import { BatchAnalysisPanel } from './BatchAnalysisPanel';
import { ProviderComparePanel } from './ProviderComparePanel';

export function AiLabTab() {
  const error = useAiLabStore((s) => s.error);

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
          AI Lab: Batch Analysis & Komparasi Multi-Provider
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Uji pemrosesan batch koleksi foto dan bandingkan performa YOLOv8, Gemini Vision, OpenAI GPT-4o, serta Mock Engine secara berdampingan.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
          {error}
        </div>
      )}

      <BatchAnalysisPanel />
      <ProviderComparePanel />
    </section>
  );
}
