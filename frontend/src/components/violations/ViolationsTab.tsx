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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            Buku Register Pelanggaran & Galeri Barang Bukti
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pilih baris pelanggaran untuk meninjau foto bukti pengendara, plat nomor, dan JSON validasi AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void fetchViolations()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw className={isLoading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
            Muat Ulang
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void exportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void exportExcel()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Ekspor Excel (.xlsx)
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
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
