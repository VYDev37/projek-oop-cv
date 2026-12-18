import { motion } from 'motion/react';
import { Activity, AlertTriangle, Car, FolderCheck, ShieldCheck } from 'lucide-react';
import { kpiGridVariants } from '../../lib/motion';
import { useCollectionStore, useConfigStore, useMonitoringStore } from '../../store';
import { MetricCard } from '../common/MetricCard';

export function MonitoringSummaryCard() {
  const stats = useCollectionStore((s) => s.stats);
  const totalCounted = useMonitoringStore((s) => s.totalCounted);
  const recentAlerts = useMonitoringStore((s) => s.recentAlerts);
  const collectionCount = useConfigStore((s) => s.collection_count);

  const totalVehicles = Math.max(stats?.total_vehicles ?? 0, totalCounted);
  const totalViolations = Math.max(stats?.total_violations ?? 0, recentAlerts.length);
  const complianceRate = stats?.compliance_rate ?? 100;

  return (
    <motion.div
      variants={kpiGridVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
    >
      <MetricCard
        label="Total Kendaraan"
        value={totalVehicles}
        icon={<Car className="h-4 w-4" />}
        accent="blue"
      />
      <MetricCard
        label="Total Pelanggaran"
        value={totalViolations}
        icon={<AlertTriangle className="h-4 w-4" />}
        accent="rose"
      />
      <MetricCard
        label="Kepatuhan Helm"
        value={`${complianceRate}%`}
        icon={<ShieldCheck className="h-4 w-4" />}
        accent="emerald"
      />
      <MetricCard
        label="Koleksi Foto"
        value={collectionCount}
        icon={<FolderCheck className="h-4 w-4" />}
        accent="amber"
        subtext="Teranalisis di sesi ini"
      />
      <div className="col-span-2 hidden items-center gap-2 text-xs text-slate-500 sm:col-span-4 dark:text-slate-400">
        <Activity className="h-3.5 w-3.5" />
        <span>Metrik sinkron dengan SQLite & pipeline real-time</span>
      </div>
    </motion.div>
  );
}
