import { useAiLabStore } from '../../store';
import { BatchAnalysisPanel } from './BatchAnalysisPanel';
import { ProviderComparePanel } from './ProviderComparePanel';

export function AiLabTab() {
  const error = useAiLabStore((s) => s.error);

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-line bg-card p-5">
        <h2 className="text-base font-bold text-ink">
          AI Lab: Batch Analysis & Komparasi Multi-Provider
        </h2>
        <p className="text-xs text-muted">
          Uji pemrosesan batch koleksi foto dan bandingkan performa YOLOv8, Gemini Vision, OpenAI GPT-4o, serta Mock Engine secara berdampingan.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-xs text-danger">
          {error}
        </div>
      )}

      <BatchAnalysisPanel />
      <ProviderComparePanel />
    </section>
  );
}
