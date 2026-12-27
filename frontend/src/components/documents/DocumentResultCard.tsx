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
    <div className="space-y-4 rounded-xl border border-line bg-card p-5">
      <div className="flex items-center gap-2 rounded-lg border border-good-line bg-good-soft px-3 py-2 text-xs font-medium text-good">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        Analisis Dokumen Selesai! (Log ID #{result.row_id})
      </div>

      <div className="space-y-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
          <FileCheck2 className="h-4 w-4 text-accent" />
          Hasil Ekstraksi Dokumen
        </h3>
        <dl className="grid grid-cols-1 gap-2 rounded-lg border border-line bg-canvas p-3.5 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Jenis Dokumen</dt>
            <dd className="font-mono font-semibold text-ink">{doc.document_type}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Nomor Dokumen</dt>
            <dd className="font-mono text-ink">{doc.document_number}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Nama Pemilik</dt>
            <dd className="font-semibold text-ink">{doc.holder_name}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Plat Terdaftar</dt>
            <dd className="font-mono font-semibold text-accent">
              {doc.registered_plate_number}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Tipe Kendaraan</dt>
            <dd className="text-ink">{doc.vehicle_type_stated}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Masa Berlaku</dt>
            <dd className="font-mono text-ink">{doc.expiry_date}</dd>
          </div>
        </dl>
      </div>

      <hr className="border-line" />

      <div className="space-y-3">
        <h3 className="text-sm font-bold text-ink">
          Status Validasi & Keabsahan Dokumen
        </h3>

        {isInvalidDoc ? (
          <div className="space-y-2">
            <StatusBadge
              label="DOKUMEN TIDAK VALID / BUKAN SIM/STNK"
              variant="danger"
            />
            <p className="rounded-lg border border-danger-line bg-danger-soft p-3 text-xs text-danger">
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

      <div className="flex items-start gap-2 rounded-lg border border-line bg-accent-soft p-3 text-xs text-ink">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <div>
          <strong>Catatan Petugas:</strong> {doc.notes}
        </div>
      </div>
    </div>
  );
}
