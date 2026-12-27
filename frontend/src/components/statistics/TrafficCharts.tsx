import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SystemStats } from '../../schemas';

interface TrafficChartsProps {
  stats: SystemStats | null;
}

function getViolationBarColor(name: string): string {
  const upper = name.toUpperCase();
  if (upper.includes('PATUH')) return 'var(--good)';
  if (upper.includes('STANDAR') || upper.includes('PERINGATAN')) return 'var(--caution)';
  return 'var(--danger)';
}

export function TrafficCharts({ stats }: TrafficChartsProps) {
  const vehicleData = Object.entries(stats?.vehicles_by_type ?? {}).map(
    ([name, count]) => ({ name, count })
  );

  const violationData = Object.entries(stats?.violations_by_type ?? {}).map(
    ([name, count]) => ({ name, count })
  );

  const tooltipStyle = {
    backgroundColor: 'var(--card)',
    borderColor: 'var(--line)',
    color: 'var(--text)',
    borderRadius: '10px',
    fontSize: '12px',
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border border-line bg-card p-5">
        <h3 className="mb-4 text-sm font-bold text-ink">
          Komposisi Jenis Kendaraan
        </h3>
        {vehicleData.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vehicleData}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" strokeOpacity={0.7} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: 'var(--muted)' }}
                  stroke="var(--line)"
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: 'var(--muted)' }}
                  stroke="var(--line)"
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Jumlah" fill="var(--accent)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-line bg-canvas text-xs text-muted">
            Belum ada data kendaraan terhitung.
          </div>
        )}
      </div>

      <div className="rounded-xl border border-line bg-card p-5">
        <h3 className="mb-4 text-sm font-bold text-ink">
          Distribusi Kategori Pelanggaran
        </h3>
        {violationData.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={violationData}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" strokeOpacity={0.7} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: 'var(--muted)' }}
                  stroke="var(--line)"
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: 'var(--muted)' }}
                  stroke="var(--line)"
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Jumlah" radius={[6, 6, 0, 0]}>
                  {violationData.map((entry) => (
                    <Cell key={entry.name} fill={getViolationBarColor(entry.name)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-line bg-canvas text-xs text-muted">
            Belum ada data pelanggaran tercatat.
          </div>
        )}
      </div>
    </div>
  );
}
