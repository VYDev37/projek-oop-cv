import {
  AlertOctagon,
  BarChart3,
  FileCheck2,
  Menu,
  Moon,
  Sun,
  Video,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { useConfigStore } from '../../store';
import { StatusBadge } from '../common/StatusBadge';

export type AppTabId = 'monitoring' | 'violations' | 'documents' | 'statistics';

interface HeaderProps {
  activeTab: AppTabId;
  onTabChange: (tab: AppTabId) => void;
}

const TABS: Array<{ id: AppTabId; label: string; icon: typeof Video }> = [
  { id: 'monitoring', label: 'Live Stream & Monitoring', icon: Video },
  { id: 'violations', label: 'Log Pelanggaran & Bukti', icon: AlertOctagon },
  { id: 'documents', label: 'Validasi Dokumen (SIM/STNK)', icon: FileCheck2 },
  { id: 'statistics', label: 'Statistik & Galeri Koleksi', icon: BarChart3 },
];

export function Header({ activeTab, onTabChange }: HeaderProps) {
  const theme = useConfigStore((s) => s.theme);
  const toggleTheme = useConfigStore((s) => s.toggleTheme);
  const toggleSidebar = useConfigStore((s) => s.toggleSidebar);
  const activeStrategyClass = useConfigStore((s) => s.active_strategy_class);
  const geminiConnected = useConfigStore((s) => s.gemini_connected);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle panel kontrol"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-50">
              Sistem Cerdas Pemantauan Lalu Lintas & Keselamatan Pengendara
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              YOLOv8 + ByteTrack • EasyOCR Plat Nomor • Google Gemini AI Multimodal • OOP Command Center
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <StatusBadge label={activeStrategyClass} variant="info" />
          <StatusBadge
            label={geminiConnected ? 'Gemini Live' : 'Gemini Simulasi'}
            variant={geminiConnected ? 'success' : 'warning'}
          />
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle tema terang/gelap"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <nav className="flex gap-1 overflow-x-auto px-6 pb-0" aria-label="Navigasi utama">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition sm:text-sm',
                isActive
                  ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
