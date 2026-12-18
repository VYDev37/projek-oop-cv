import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronRight, ShieldAlert, X } from 'lucide-react';
import { TRANSITION_FAST } from '../../lib/motion';
import type { ViolationRecord } from '../../schemas';
import { StatusBadge } from '../common/StatusBadge';

interface ForensicDetailPanelProps {
  record: ViolationRecord;
  onClose?: () => void;
}

export function ForensicDetailPanel({ record, onClose }: ForensicDetailPanelProps) {
  const [showJson, setShowJson] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            Peninjauan Bukti Forensik Pelanggaran #{record.id}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            label={record.status_tilang}
            variant={record.violation_type === 'PATUH' ? 'success' : 'danger'}
          />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel bukti forensik"
              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Foto Bukti Pengendara
          </p>
          {record.rider_image_url ? (
            <img
              src={record.rider_image_url}
              alt={`Bukti pengendara #${record.id}`}
              className="max-h-64 w-full rounded-lg border border-slate-200 object-contain bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
            />
          ) : (
            <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-400 dark:border-slate-700">
              Citra bukti pengendara tidak tersedia.
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Foto Bukti Plat Nomor
          </p>
          {record.plate_image_url ? (
            <img
              src={record.plate_image_url}
              alt={`Bukti plat #${record.id}`}
              className="max-h-64 w-full rounded-lg border border-slate-200 object-contain bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
            />
          ) : (
            <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-400 dark:border-slate-700">
              Citra bukti plat tidak tersedia.
            </div>
          )}
        </div>

        <div className="space-y-3 text-xs">
          <p className="font-semibold text-slate-700 dark:text-slate-200">
            Detail Analisis AI Keselamatan
          </p>
          <dl className="space-y-1.5 text-slate-600 dark:text-slate-300">
            <div>
              <dt className="inline font-semibold">Nomor Polisi (OCR): </dt>
              <dd className="inline">
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">
                  {record.license_plate}
                </code>
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold">Jenis Pelanggaran: </dt>
              <dd className="inline">{record.violation_type}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Tingkat Keparahan: </dt>
              <dd className="inline">{record.severity}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Status Helm: </dt>
              <dd className="inline">{record.helmet_status}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Confidence Score: </dt>
              <dd className="inline font-mono">{record.gemini_confidence}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Status Penindakan: </dt>
              <dd className="inline">{record.status_tilang}</dd>
            </div>
          </dl>

          <div>
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {showJson ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              Payload Structured JSON Validation
            </button>
            <AnimatePresence initial={false}>
              {showJson && (
                <motion.pre
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={TRANSITION_FAST}
                  className="mt-2 max-h-48 overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] text-emerald-300 dark:border-slate-800"
                >
                  {JSON.stringify(record.gemini_safety_validation, null, 2)}
                </motion.pre>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
