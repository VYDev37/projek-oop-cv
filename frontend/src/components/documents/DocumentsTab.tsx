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
      <div className="rounded-xl border border-line bg-card p-5">
        <h2 className="text-base font-bold text-ink">
          Verifikasi Dokumen Berkendara & Cross-Check Nopol Kamera
        </h2>
        <p className="text-xs text-muted">
          Mengekstrak data dari dokumen resmi (SIM/STNK) dan membandingkan kecocokan nomor polisi dengan tangkapan kamera.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-xs text-danger">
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
                className="flex h-full min-h-64 items-center justify-center rounded-xl border border-dashed border-line bg-card p-6 text-center text-xs text-muted"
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
