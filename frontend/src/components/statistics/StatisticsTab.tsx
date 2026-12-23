import { useEffect } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Car, FolderCheck, ShieldCheck } from 'lucide-react';
import { kpiGridVariants } from '../../lib/motion';
import { useCollectionStore } from '../../store';
import { MetricCard } from '../common/MetricCard';
import { CollectionGallery } from './CollectionGallery';
import { TrafficCharts } from './TrafficCharts';

export function StatisticsTab() {
  const stats = useCollectionStore((s) => s.stats);
  const error = useCollectionStore((s) => s.error);
  const fetchStats = useCollectionStore((s) => s.fetchStats);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  return (
    <section className="space-y-6">
      {error && (
        <div className="rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-xs text-danger">
          {error}
        </div>
      )}

      <motion.div
        variants={kpiGridVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <MetricCard
          label="Total Kendaraan Terhitung"
          value={stats?.total_vehicles ?? 0}
          icon={<Car className="h-4 w-4" />}
          accent="leaf"
        />
        <MetricCard
          label="Total Pelanggaran"
          value={stats?.total_violations ?? 0}
          icon={<AlertTriangle className="h-4 w-4" />}
          accent="leaf"
        />
        <MetricCard
          label="Kepatuhan Helm"
          value={`${stats?.compliance_rate ?? 100}%`}
          icon={<ShieldCheck className="h-4 w-4" />}
          accent="leaf"
        />
        <MetricCard
          label="Koleksi Foto"
          value={stats?.collection_count ?? 0}
          icon={<FolderCheck className="h-4 w-4" />}
          accent="leaf"
        />
      </motion.div>

      <TrafficCharts stats={stats} />

      <CollectionGallery />
    </section>
  );
}
