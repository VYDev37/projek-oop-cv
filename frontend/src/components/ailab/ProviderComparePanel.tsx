import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GitCompare, Loader2, UploadCloud } from 'lucide-react';
import { panelSlideVariants } from '../../lib/motion';
import { VisionStrategySchema, type VisionStrategy } from '../../schemas';
import { useAiLabStore } from '../../store';
import { StatusBadge } from '../common/StatusBadge';

const PROVIDER_OPTIONS: Array<{ value: VisionStrategy; label: string }> = [
  { value: 'yolov8', label: 'YOLOv8 + EasyOCR (Local CV)' },
  { value: 'gemini', label: 'Google Gemini Vision (Cloud)' },
  { value: 'gpt4', label: 'OpenAI GPT-4o Vision (Cloud / Simulasi)' },
  { value: 'mock', label: 'Mock Vision Engine (Offline)' },
];

export function ProviderComparePanel() {
  const compareResult = useAiLabStore((s) => s.compareResult);
  const isComparing = useAiLabStore((s) => s.isComparing);
  const compareProviders = useAiLabStore((s) => s.compareProviders);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [providerA, setProviderA] = useState<VisionStrategy>('gpt4');
  const [providerB, setProviderB] = useState<VisionStrategy>('mock');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (nextFile: File | undefined) => {
    if (!nextFile) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(nextFile);
    setPreviewUrl(URL.createObjectURL(nextFile));
  };

  const handleCompare = async () => {
    if (!file) return;
    await compareProviders({ file, providerA, providerB });
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
          <GitCompare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Komparasi 2 Provider Vision AI
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Bandingkan caption, kategori, tag, dan kecepatan pemrosesan antara 2 engine Vision AI secara berdampingan.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center transition-colors hover:border-blue-500 md:col-span-5 dark:border-slate-700 dark:bg-slate-800/50">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Pratinjau komparasi"
              className="max-h-36 rounded-lg object-contain"
            />
          ) : (
            <>
              <UploadCloud className="mb-1.5 h-6 w-6 text-blue-600 dark:text-blue-400" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Unggah 1 Foto untuk Komparasi
              </span>
            </>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
        </label>

        <div className="flex flex-col justify-center gap-3 md:col-span-7">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Provider A
              </label>
              <select
                value={providerA}
                onChange={(e) => {
                  const parsed = VisionStrategySchema.safeParse(e.target.value);
                  if (parsed.success) setProviderA(parsed.data);
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {PROVIDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Provider B
              </label>
              <select
                value={providerB}
                onChange={(e) => {
                  const parsed = VisionStrategySchema.safeParse(e.target.value);
                  if (parsed.success) setProviderB(parsed.data);
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {PROVIDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={!file || isComparing}
            onClick={() => void handleCompare()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isComparing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Membandingkan Provider...
              </>
            ) : (
              <>
                <GitCompare className="h-4 w-4" />
                Bandingkan 2 Provider
              </>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {compareResult && (
          <motion.div
            key={`${compareResult.provider_a.name}-${compareResult.provider_b.name}-${compareResult.tag_agreement_rate}`}
            variants={panelSlideVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800"
          >
            <div className="grid gap-4 md:grid-cols-2">
              {[
                { label: 'Provider A', data: compareResult.provider_a },
                { label: 'Provider B', data: compareResult.provider_b },
              ].map(({ label, data }) => (
                <div
                  key={label}
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {label}: {data.name}
                    </span>
                    <StatusBadge
                      label={data.is_safe ? 'SAFE' : 'UNSAFE'}
                      variant={data.is_safe ? 'success' : 'danger'}
                    />
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    <strong>Kategori:</strong> {data.kategori} •{' '}
                    <span className="font-mono">{data.processing_time_ms ?? 0} ms</span>
                  </p>
                  <p className="text-slate-700 dark:text-slate-200">{data.caption}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {data.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
              <span>
                <strong>Tag Bersama:</strong>{' '}
                {compareResult.shared_tags.length > 0
                  ? compareResult.shared_tags.map((t) => `#${t}`).join(', ')
                  : 'Tidak ada tag identik'}
              </span>
              <StatusBadge
                label={`Agreement: ${compareResult.tag_agreement_rate}%`}
                variant="info"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
