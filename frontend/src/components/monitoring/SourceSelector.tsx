import { Camera, Film, ImagePlus, Radio, Upload, Video } from 'lucide-react';
import { cn } from '../../lib/cn';
import type { MonitoringSourceType } from '../../store';

interface SourceSelectorProps {
  value: MonitoringSourceType;
  onChange: (source: MonitoringSourceType) => void;
}

const SOURCES: Array<{
  id: MonitoringSourceType;
  label: string;
  icon: typeof Video;
}> = [
  { id: 'demo_video', label: 'Demo Video Sampel', icon: Film },
  { id: 'upload_video', label: 'Unggah Berkas Video', icon: Upload },
  { id: 'stream_url', label: 'Stream URL / CCTV', icon: Radio },
  { id: 'webcam_live', label: 'Webcam / Kamera (Live)', icon: Video },
  { id: 'upload_photo', label: 'Unggah Foto (Gambar)', icon: ImagePlus },
  { id: 'camera_photo', label: 'Ambil Foto Langsung', icon: Camera },
];

export function SourceSelector({ value, onChange }: SourceSelectorProps) {
  return (
    <div className="space-y-2">
      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Pilih Sumber Pemantauan
      </span>
      <div className="flex flex-wrap gap-2">
        {SOURCES.map((item) => {
          const Icon = item.icon;
          const active = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60',
                active
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
