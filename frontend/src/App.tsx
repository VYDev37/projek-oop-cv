import { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { TabLoadingFallback } from './components/common/TabLoadingFallback';
import { Header, type AppTabId } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { MonitoringTab } from './components/monitoring/MonitoringTab';
import { useTheme } from './hooks/useTheme';
import { tabContentVariants } from './lib/motion';
import { useCollectionStore, useConfigStore } from './store';

const ViolationsTab = lazy(() =>
  import('./components/violations/ViolationsTab').then((m) => ({
    default: m.ViolationsTab,
  }))
);
const DocumentsTab = lazy(() =>
  import('./components/documents/DocumentsTab').then((m) => ({
    default: m.DocumentsTab,
  }))
);
const StatisticsTab = lazy(() =>
  import('./components/statistics/StatisticsTab').then((m) => ({
    default: m.StatisticsTab,
  }))
);

export function App() {
  useTheme();

  const [activeTab, setActiveTab] = useState<AppTabId>('monitoring');
  const fetchConfig = useConfigStore((s) => s.fetchConfig);
  const fetchStats = useCollectionStore((s) => s.fetchStats);
  const configError = useConfigStore((s) => s.error);

  useEffect(() => {
    void fetchConfig();
    void fetchStats();
  }, [fetchConfig, fetchStats]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header activeTab={activeTab} onTabChange={setActiveTab} />

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            {configError && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                Peringatan koneksi backend: {configError}. Pastikan server FastAPI berjalan di port
                8000 (`uv run uvicorn api:app --reload --port 8000`).
              </div>
            )}

            <ErrorBoundary fallbackTitle="Gagal memuat modul tampilan">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTab}
                  variants={tabContentVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <Suspense fallback={<TabLoadingFallback />}>
                    {activeTab === 'monitoring' && <MonitoringTab />}
                    {activeTab === 'violations' && <ViolationsTab />}
                    {activeTab === 'documents' && <DocumentsTab />}
                    {activeTab === 'statistics' && <StatisticsTab />}
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
