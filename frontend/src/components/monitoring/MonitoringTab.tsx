import { AnimatePresence, motion } from 'motion/react';
import { tabContentVariants } from '../../lib/motion';
import { useMonitoringStore } from '../../store';
import { MonitoringSummaryCard } from './MonitoringSummaryCard';
import { SourceSelector } from './SourceSelector';
import { StaticInspectionView } from './StaticInspectionView';
import { VideoStreamView } from './VideoStreamView';

export function MonitoringTab() {
  const sourceType = useMonitoringStore((s) => s.sourceType);
  const setSourceType = useMonitoringStore((s) => s.setSourceType);
  const error = useMonitoringStore((s) => s.error);

  const isImageMode = sourceType === 'upload_photo' || sourceType === 'camera_photo';

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">
            Pemantauan Lalu Lintas Real-Time & Inspeksi ETLE
          </h2>
        </div>
        <SourceSelector value={sourceType} onChange={setSourceType} />
      </div>

      <MonitoringSummaryCard />

      {error && (
        <div className="rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-xs text-danger">
          {error}
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={sourceType}
          variants={tabContentVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          {isImageMode ? <StaticInspectionView /> : <VideoStreamView />}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
