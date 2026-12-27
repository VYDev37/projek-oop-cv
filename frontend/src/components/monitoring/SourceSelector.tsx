import { Camera, Film, ImagePlus, Upload, Video } from 'lucide-react';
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
  { id: 'webcam_live', label: 'Webcam / Kamera (Live)', icon: Video },
  { id: 'upload_photo', label: 'Unggah Foto (Gambar)', icon: ImagePlus },
  { id: 'camera_photo', label: 'Ambil Foto Langsung', icon: Camera },
];

export function SourceSelector({ value, onChange }: SourceSelectorProps) {
  return (
    <div className="space-y-2">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted">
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
              aria-pressed={active}
              onClick={() => onChange(item.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                active
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-line bg-card text-ink hover:bg-subtle'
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
