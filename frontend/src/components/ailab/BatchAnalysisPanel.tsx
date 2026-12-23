import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FolderKanban, Layers, Loader2, Sparkles, UploadCloud } from 'lucide-react';
import { panelSlideVariants } from '../../lib/motion';
import { useAiLabStore, useCollectionStore, useConfigStore } from '../../store';
import { StatusBadge } from '../common/StatusBadge';

export function BatchAnalysisPanel() {
  const batchResult = useAiLabStore((s) => s.batchResult);
  const isBatchRunning = useAiLabStore((s) => s.isBatchRunning);
  const runBatchUpload = useAiLabStore((s) => s.runBatchUpload);
  const runBatchSamples = useAiLabStore((s) => s.runBatchSamples);
  const activeStrategyClass = useConfigStore((s) => s.active_strategy_class);
  const fetchConfig = useConfigStore((s) => s.fetchConfig);
  const fetchStats = useCollectionStore((s) => s.fetchStats);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleRunUpload = async () => {
    if (selectedFiles.length === 0) return;
    await runBatchUpload(selectedFiles);
    await Promise.all([fetchConfig(), fetchStats()]);
  };

  const handleRunSamples = async () => {
    await runBatchSamples();
    await Promise.all([fetchConfig(), fetchStats()]);
  };

  return (
    <div className="space-y-4 rounded-xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <Layers className="h-4 w-4 text-accent" />
            Batch Analysis (Multi-Foto)
          </h3>
          <p className="text-xs text-muted">
            Proses banyak foto sekaligus melalui <code>PhotoCollection.batch_analyze()</code> dengan strategi aktif{' '}
            <strong className="text-ink">{activeStrategyClass}</strong>.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-canvas p-5 text-center transition-colors hover:border-accent hover:bg-accent-soft">
          <UploadCloud className="mb-1.5 h-6 w-6 text-accent" />
          <span className="text-xs font-semibold text-ink">
            {selectedFiles.length > 0
              ? `${selectedFiles.length} berkas foto dipilih`
              : 'Pilih Beberapa Foto (JPG/PNG/WEBP, maks 20)'}
          </span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const list = e.target.files ? Array.from(e.target.files) : [];
              setSelectedFiles(list);
            }}
          />
        </label>

        <div className="flex flex-col justify-center gap-2.5">
          <button
            type="button"
            disabled={selectedFiles.length === 0 || isBatchRunning}
            onClick={() => void handleRunUpload()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isBatchRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Proses Batch Foto Unggahan ({selectedFiles.length})
          </button>

          <button
            type="button"
            disabled={isBatchRunning}
            onClick={() => void handleRunSamples()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-card px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:bg-subtle disabled:opacity-50"
          >
            <FolderKanban className="h-4 w-4" />
            Analisis Semua Sampel (data/samples)
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {batchResult && (
          <motion.div
            key={`batch-${batchResult.processed_count}-${batchResult.strategy_class}`}
            variants={panelSlideVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="space-y-3 border-t border-line pt-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-good-line bg-good-soft px-3.5 py-2.5 text-xs text-good">
              <span>
                Berhasil memproses <strong>{batchResult.processed_count}</strong> dari{' '}
                {batchResult.requested_count} foto via <code>{batchResult.strategy_class}</code>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  label={`Safe: ${batchResult.moderation_report.safe_count}`}
                  variant="success"
                />
                <StatusBadge
                  label={`Unsafe: ${batchResult.moderation_report.unsafe_count}`}
                  variant={batchResult.moderation_report.unsafe_count > 0 ? 'danger' : 'neutral'}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {batchResult.items.map((item, idx) => (
                <div
                  key={`${item.timestamp}-${idx}`}
                  className="rounded-lg border border-line bg-canvas p-3 text-xs"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <StatusBadge
                      label={item.is_safe ? 'SAFE' : 'UNSAFE'}
                      variant={item.is_safe ? 'success' : 'danger'}
                    />
                    <span className="font-mono text-[11px] text-muted">
                      {item.processing_time_ms ?? 0} ms
                    </span>
                  </div>
                  <p className="font-semibold text-ink">{item.kategori}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-muted">{item.caption}</p>
                  {item.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {item.tags.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
