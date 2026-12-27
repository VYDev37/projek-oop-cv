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
    <div className="space-y-4 rounded-xl border border-line bg-card p-5">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
          <GitCompare className="h-4 w-4 text-accent" />
          Komparasi 2 Provider Vision AI
        </h3>
        <p className="text-xs text-muted">
          Bandingkan caption, kategori, tag, dan kecepatan pemrosesan antara 2 engine Vision AI secara berdampingan.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-canvas p-4 text-center transition-colors hover:border-accent hover:bg-accent-soft md:col-span-5">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Pratinjau komparasi"
              className="max-h-36 rounded-lg object-contain"
            />
          ) : (
            <>
              <UploadCloud className="mb-1.5 h-6 w-6 text-accent" />
              <span className="text-xs font-semibold text-ink">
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
              <label className="block text-xs font-semibold text-muted">
                Provider A
              </label>
              <select
                value={providerA}
                onChange={(e) => {
                  const parsed = VisionStrategySchema.safeParse(e.target.value);
                  if (parsed.success) setProviderA(parsed.data);
                }}
                className="w-full rounded-lg border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {PROVIDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-muted">
                Provider B
              </label>
              <select
                value={providerB}
                onChange={(e) => {
                  const parsed = VisionStrategySchema.safeParse(e.target.value);
                  if (parsed.success) setProviderB(parsed.data);
                }}
                className="w-full rounded-lg border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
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
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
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
            className="space-y-3 border-t border-line pt-4"
          >
            <div className="grid gap-4 md:grid-cols-2">
              {[
                { label: 'Provider A', data: compareResult.provider_a },
                { label: 'Provider B', data: compareResult.provider_b },
              ].map(({ label, data }) => (
                <div
                  key={label}
                  className="space-y-2 rounded-xl border border-line bg-canvas p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">
                      {label}: {data.name}
                    </span>
                    <StatusBadge
                      label={data.is_safe ? 'SAFE' : 'UNSAFE'}
                      variant={data.is_safe ? 'success' : 'danger'}
                    />
                  </div>
                  <p className="text-muted">
                    <strong>Kategori:</strong> {data.kategori} •{' '}
                    <span className="font-mono">{data.processing_time_ms ?? 0} ms</span>
                  </p>
                  <p className="text-ink">{data.caption}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {data.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-accent-soft px-4 py-2.5 text-xs text-ink">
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
