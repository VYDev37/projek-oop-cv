import { cn } from '../../lib/cn';
import type { ViolationRecord } from '../../schemas';
import { StatusBadge } from '../common/StatusBadge';

interface ViolationsTableProps {
  items: ViolationRecord[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function ViolationsTable({ items, selectedId, onSelect }: ViolationsTableProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-card p-6 text-center text-xs text-muted">
        Belum ada data pelanggaran di database. Jalankan pemantauan video atau inspeksi foto terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-line bg-subtle text-[11px] font-semibold uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Waktu</th>
              <th className="px-4 py-3">Track</th>
              <th className="px-4 py-3">Kendaraan</th>
              <th className="px-4 py-3">Plat Nomor</th>
              <th className="px-4 py-3">Pelanggaran</th>
              <th className="px-4 py-3">Status Helm</th>
              <th className="px-4 py-3">Keparahan</th>
              <th className="px-4 py-3">Status Tilang</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((row) => {
              const isSelected = row.id === selectedId;
              const isTicket = row.status_tilang.includes('TILANG') || row.violation_type !== 'PATUH';
              return (
                <tr
                  key={row.id}
                  onClick={() => onSelect(row.id)}
                  className={cn(
                    'cursor-pointer transition-colors hover:bg-accent-soft',
                    isSelected && 'bg-accent-soft'
                  )}
                >
                  <td className="px-4 py-2.5 font-mono font-semibold text-ink">
                    #{row.id}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted">
                    {row.timestamp}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-muted">
                    {row.track_id ?? '-'}
                  </td>
                  <td className="px-4 py-2.5 uppercase text-ink">
                    {row.vehicle_type}
                  </td>
                  <td className="px-4 py-2.5">
                    <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">
                      {row.license_plate}
                    </code>
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge
                      label={row.violation_type}
                      variant={row.violation_type === 'PATUH' ? 'success' : 'danger'}
                    />
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {row.helmet_status}
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    {row.severity}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge
                      label={row.status_tilang}
                      variant={isTicket ? 'warning' : 'success'}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
