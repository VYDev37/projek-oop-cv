import { CheckCircle2, FileCheck2, Info } from 'lucide-react';
import type { DocumentVerifyResponse } from '../../schemas';
import { StatusBadge } from '../common/StatusBadge';

interface DocumentResultCardProps {
  result: DocumentVerifyResponse;
}

export function DocumentResultCard({ result }: DocumentResultCardProps) {
  const { document: doc, match_status } = result;
  const isInvalidDoc =
    !doc.is_document_valid ||
    doc.document_type === 'TIDAK_DIKETAHUI' ||
    doc.document_type === 'TIDAK_VALID';

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        Analisis Dokumen Selesai! (Log ID #{result.row_id})
      </div>

      <div className="space-y-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
          <FileCheck2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Hasil Ekstraksi Dokumen
        </h3>
        <dl className="grid grid-cols-1 gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Jenis Dokumen</dt>
            <dd className="font-mono font-semibold text-slate-800 dark:text-slate-100">
              {doc.document_type}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Nomor Dokumen</dt>
            <dd className="font-mono text-slate-800 dark:text-slate-100">
              {doc.document_number}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Nama Pemilik</dt>
            <dd className="font-semibold text-slate-800 dark:text-slate-100">
              {doc.holder_name}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Plat Terdaftar</dt>
            <dd className="font-mono font-semibold text-blue-600 dark:text-blue-400">
              {doc.registered_plate_number}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Tipe Kendaraan</dt>
            <dd className="text-slate-800 dark:text-slate-100">{doc.vehicle_type_stated}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Masa Berlaku</dt>
            <dd className="font-mono text-slate-800 dark:text-slate-100">{doc.expiry_date}</dd>
          </div>
        </dl>
      </div>

      <hr className="border-slate-200 dark:border-slate-800" />

      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
          Status Validasi & Keabsahan Dokumen
        </h3>

        {isInvalidDoc ? (
          <div className="space-y-2">
            <StatusBadge
              label="DOKUMEN TIDAK VALID / BUKAN SIM/STNK"
              variant="danger"
            />
            <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
              Berkas yang diunggah DITOLAK karena bukan merupakan dokumen resmi SIM atau STNK yang sah.
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <StatusBadge label="DOKUMEN RESMI TERVERIFIKASI" variant="success" />
            <StatusBadge
              label={
                match_status === 'MATCH'
                  ? 'PLAT COCOK (MATCH)'
                  : match_status === 'MISMATCH'
                    ? 'PLAT TIDAK COCOK (MISMATCH)'
                    : 'PLAT TIDAK DAPAT DIVERIFIKASI'
              }
              variant={
                match_status === 'MATCH'
                  ? 'success'
                  : match_status === 'MISMATCH'
                    ? 'danger'
                    : 'warning'
              }
            />
            <StatusBadge
              label={
                doc.is_expired
                  ? 'DOKUMEN KEDALUWARSA / MATI PAJAK'
                  : 'MASA BERLAKU AKTIF'
              }
              variant={doc.is_expired ? 'danger' : 'success'}
            />
          </div>
        )}
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <div>
          <strong>Catatan Petugas:</strong> {doc.notes}
        </div>
      </div>
    </div>
  );
}
