import { AnimatePresence, motion } from 'motion/react';
import { panelSlideVariants } from '../../lib/motion';
import { useDocumentStore } from '../../store';
import { DocumentResultCard } from './DocumentResultCard';
import { DocumentUploadForm } from './DocumentUploadForm';

export function DocumentsTab() {
  const result = useDocumentStore((s) => s.result);
  const error = useDocumentStore((s) => s.error);

  return (
    <section className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
          Verifikasi Dokumen Berkendara & Cross-Check Nopol Kamera
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Mengekstrak data dari dokumen resmi (SIM/STNK) dan membandingkan kecocokan nomor polisi dengan tangkapan kamera.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <DocumentUploadForm />
        <div>
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div
                key={`doc-${result.row_id}`}
                variants={panelSlideVariants}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <DocumentResultCard result={result} />
              </motion.div>
            ) : (
              <motion.div
                key="doc-empty"
                variants={panelSlideVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="flex h-full min-h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-400 dark:border-slate-700 dark:bg-slate-900"
              >
                Pilih sampel atau unggah dokumen di sebelah kiri, lalu klik &ldquo;Verifikasi Keabsahan Dokumen&rdquo;.
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
