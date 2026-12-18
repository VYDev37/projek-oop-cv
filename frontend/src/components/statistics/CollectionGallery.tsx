import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Download, Search, ShieldCheck, Tag } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { cn } from '../../lib/cn';
import { galleryCardVariants, TRANSITION_FAST } from '../../lib/motion';
import type { SafetyFilter } from '../../schemas';
import { useCollectionStore } from '../../store';
import { StatusBadge } from '../common/StatusBadge';

const CATEGORY_OPTIONS = [
  'Semua Kategori',
  'Patuhi Aturan (Tertib Lalu Lintas)',
  'Pelanggaran Helm / Keselamatan',
  'Plat Nomor Kendaraan (ETLE)',
  'Dokumen STNK (Verifikasi Korlantas)',
  'Umum',
];

const SAFETY_FILTERS: Array<{ id: SafetyFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'safe', label: 'Safe Only' },
  { id: 'unsafe', label: 'Unsafe Only' },
];

export function CollectionGallery() {
  const photos = useCollectionStore((s) => s.photos);
  const popularTags = useCollectionStore((s) => s.popularTags);
  const moderationReport = useCollectionStore((s) => s.moderationReport);
  const searchTag = useCollectionStore((s) => s.searchTag);
  const selectedCategory = useCollectionStore((s) => s.selectedCategory);
  const safetyFilter = useCollectionStore((s) => s.safetyFilter);
  const isLoading = useCollectionStore((s) => s.isLoading);
  const setSearchTag = useCollectionStore((s) => s.setSearchTag);
  const setSelectedCategory = useCollectionStore((s) => s.setSelectedCategory);
  const setSafetyFilter = useCollectionStore((s) => s.setSafetyFilter);
  const fetchCollection = useCollectionStore((s) => s.fetchCollection);
  const exportCollectionCsv = useCollectionStore((s) => s.exportCollectionCsv);

  const debouncedTag = useDebounce(searchTag, 300);

  useEffect(() => {
    void fetchCollection(debouncedTag, selectedCategory, safetyFilter);
  }, [debouncedTag, selectedCategory, safetyFilter, fetchCollection]);

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
            Galeri Koleksi Foto & Audit Moderasi
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Menampilkan {photos.length} foto teranalisis (Iterator Pattern & ContentModerator)
          </p>
        </div>

        <button
          type="button"
          disabled={photos.length === 0}
          onClick={() => void exportCollectionCsv()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Download className="h-3.5 w-3.5" />
          Ekspor Koleksi ke CSV
        </button>
      </div>

      {/* Moderation Report Summary */}
      {moderationReport && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
              <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Laporan Moderasi:
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              Total: <strong>{moderationReport.total_photos}</strong>
            </span>
            <StatusBadge label={`Safe: ${moderationReport.safe_count}`} variant="success" />
            <StatusBadge
              label={`Unsafe: ${moderationReport.unsafe_count}`}
              variant={moderationReport.unsafe_count > 0 ? 'danger' : 'neutral'}
            />
            <span className="text-slate-600 dark:text-slate-300">
              Kepatuhan: <strong>{moderationReport.safe_rate_percentage}%</strong>
            </span>
          </div>
          <StatusBadge
            label={moderationReport.status}
            variant={moderationReport.unsafe_count === 0 ? 'success' : 'warning'}
          />
        </div>
      )}

      {/* Filters */}
      <div className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTag}
            onChange={(e) => setSearchTag(e.target.value)}
            placeholder="Cari berdasarkan tag (misal: motorcycle, etle)..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none md:col-span-4 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {CATEGORY_OPTIONS.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 md:col-span-3">
          {SAFETY_FILTERS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSafetyFilter(opt.id)}
              className={cn(
                'flex-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors',
                safetyFilter === opt.id
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Popular Tags */}
      {popularTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Tag className="h-3.5 w-3.5" />
            Tag Populer:
          </span>
          {popularTags.map((item) => (
            <button
              key={item.tag}
              type="button"
              onClick={() => setSearchTag(item.tag)}
              className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60"
            >
              #{item.tag} ({item.count})
            </button>
          ))}
          {searchTag && (
            <button
              type="button"
              onClick={() => setSearchTag('')}
              className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            >
              Reset filter
            </button>
          )}
        </div>
      )}

      {/* Photo Grid */}
      {isLoading ? (
        <div className="py-10 text-center text-xs text-slate-400">
          Memuat galeri koleksi...
        </div>
      ) : photos.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo, index) => {
            const imgSrc = photo.annotated_image_url ?? photo.image_url;
            return (
              <motion.article
                key={`${photo.timestamp}-${index}`}
                variants={galleryCardVariants}
                initial="initial"
                animate="animate"
                transition={{ ...TRANSITION_FAST, delay: Math.min(index * 0.03, 0.18) }}
                whileHover={{ y: -2 }}
                className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition-shadow duration-200 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-950 dark:hover:border-blue-700/60"
              >
                {imgSrc && (
                  <img
                    src={imgSrc}
                    alt={photo.caption}
                    className="h-44 w-full border-b border-slate-200 object-cover dark:border-slate-800"
                  />
                )}
                <div className="space-y-1.5 p-3.5 text-xs">
                  <StatusBadge
                    label={photo.is_safe ? 'TERTIB / SAFE' : 'PELANGGARAN / UNSAFE'}
                    variant={photo.is_safe ? 'success' : 'danger'}
                  />
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {photo.kategori}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    <strong>Plat OCR:</strong>{' '}
                    <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono dark:bg-slate-800">
                      {photo.ocr_text || '-'}
                    </code>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {photo.provider} • {photo.processing_time_ms ?? 0} ms
                  </p>
                  <p className="line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {photo.caption}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-400 dark:border-slate-700">
          Belum ada foto dalam koleksi yang sesuai filter. Lakukan analisis citra di Tab Live
          Stream & Monitoring.
        </div>
      )}
    </div>
  );
}
