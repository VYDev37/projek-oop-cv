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
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Belum ada data pelanggaran di database. Jalankan pemantauan video atau inspeksi foto terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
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
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((row) => {
              const isSelected = row.id === selectedId;
              const isTicket = row.status_tilang.includes('TILANG') || row.violation_type !== 'PATUH';
              return (
                <tr
                  key={row.id}
                  onClick={() => onSelect(row.id)}
                  className={cn(
                    'cursor-pointer transition-colors hover:bg-blue-50/60 dark:hover:bg-blue-950/30',
                    isSelected && 'bg-blue-50 dark:bg-blue-950/40'
                  )}
                >
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-700 dark:text-slate-200">
                    #{row.id}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-slate-600 dark:text-slate-300">
                    {row.timestamp}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300">
                    {row.track_id ?? '-'}
                  </td>
                  <td className="px-4 py-2.5 uppercase text-slate-700 dark:text-slate-200">
                    {row.vehicle_type}
                  </td>
                  <td className="px-4 py-2.5">
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                      {row.license_plate}
                    </code>
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge
                      label={row.violation_type}
                      variant={row.violation_type === 'PATUH' ? 'success' : 'danger'}
                    />
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {row.helmet_status}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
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
