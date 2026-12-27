import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { panelSlideVariants } from '../../lib/motion';
import { useViolationsStore } from '../../store';
import { ForensicDetailPanel } from './ForensicDetailPanel';
import { ViolationsTable } from './ViolationsTable';

export function ViolationsTab() {
  const items = useViolationsStore((s) => s.items);
  const selectedId = useViolationsStore((s) => s.selectedId);
  const isLoading = useViolationsStore((s) => s.isLoading);
  const isExporting = useViolationsStore((s) => s.isExporting);
  const error = useViolationsStore((s) => s.error);
  const fetchViolations = useViolationsStore((s) => s.fetchViolations);
  const selectViolation = useViolationsStore((s) => s.selectViolation);
  const exportCsv = useViolationsStore((s) => s.exportCsv);
  const exportExcel = useViolationsStore((s) => s.exportExcel);

  useEffect(() => {
    void fetchViolations();
  }, [fetchViolations]);

  const selectedRecord = items.find((item) => item.id === selectedId) ?? null;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card p-5">
        <div>
          <h2 className="text-base font-bold text-ink">
            Buku Register Pelanggaran & Galeri Barang Bukti
          </h2>
          <p className="text-xs text-muted">
            Pilih baris pelanggaran untuk meninjau foto bukti pengendara, plat nomor, dan JSON validasi AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void fetchViolations()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-subtle disabled:opacity-50"
          >
            <RefreshCw className={isLoading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
            Muat Ulang
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void exportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-subtle disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void exportExcel()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Ekspor Excel (.xlsx)
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-xs text-danger">
          {error}
        </div>
      )}

      <ViolationsTable
        items={items}
        selectedId={selectedId}
        onSelect={(id) => selectViolation(id === selectedId ? null : id)}
      />

      <AnimatePresence mode="wait">
        {selectedRecord && (
          <motion.div
            key={selectedRecord.id}
            variants={panelSlideVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <ForensicDetailPanel
              record={selectedRecord}
              onClose={() => selectViolation(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
