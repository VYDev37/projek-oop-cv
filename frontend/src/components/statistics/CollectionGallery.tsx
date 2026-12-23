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
    <div className="space-y-4 rounded-xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-ink">
            Galeri Koleksi Foto & Audit Moderasi
          </h3>
          <p className="text-xs text-muted">
            Menampilkan {photos.length} foto teranalisis (Iterator Pattern & ContentModerator)
          </p>
        </div>

        <button
          type="button"
          disabled={photos.length === 0}
          onClick={() => void exportCollectionCsv()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Ekspor Koleksi ke CSV
        </button>
      </div>

      {/* Moderation Report Summary */}
      {moderationReport && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <ShieldCheck className="h-4 w-4 text-accent" />
              Laporan Moderasi:
            </span>
            <span className="text-muted">
              Total: <strong className="text-ink">{moderationReport.total_photos}</strong>
            </span>
            <StatusBadge label={`Safe: ${moderationReport.safe_count}`} variant="success" />
            <StatusBadge
              label={`Unsafe: ${moderationReport.unsafe_count}`}
              variant={moderationReport.unsafe_count > 0 ? 'danger' : 'neutral'}
            />
            <span className="text-muted">
              Kepatuhan: <strong className="text-ink">{moderationReport.safe_rate_percentage}%</strong>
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
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted" />
          <input
            type="text"
            value={searchTag}
            onChange={(e) => setSearchTag(e.target.value)}
            placeholder="Cari berdasarkan tag (misal: motorcycle, etle)..."
            className="w-full rounded-lg border border-line bg-canvas py-2 pr-3 pl-9 text-xs text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none md:col-span-4"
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
              aria-pressed={safetyFilter === opt.id}
              onClick={() => setSafetyFilter(opt.id)}
              className={cn(
                'flex-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors',
                safetyFilter === opt.id
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-line bg-card text-ink hover:bg-subtle'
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
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted">
            <Tag className="h-3.5 w-3.5" />
            Tag Populer:
          </span>
          {popularTags.map((item) => (
            <button
              key={item.tag}
              type="button"
              onClick={() => setSearchTag(item.tag)}
              className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent transition-colors hover:bg-accent hover:text-on-accent"
            >
              #{item.tag} ({item.count})
            </button>
          ))}
          {searchTag && (
            <button
              type="button"
              onClick={() => setSearchTag('')}
              className="rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-muted transition-colors hover:text-ink"
            >
              Reset filter
            </button>
          )}
        </div>
      )}

      {/* Photo Grid */}
      {isLoading ? (
        <div className="py-10 text-center text-xs text-muted">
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
                className="overflow-hidden rounded-xl border border-line bg-canvas transition-shadow duration-200 hover:border-accent hover:shadow-md"
              >
                {imgSrc && (
                  <img
                    src={imgSrc}
                    alt={photo.caption}
                    className="h-44 w-full border-b border-line object-cover"
                  />
                )}
                <div className="space-y-1.5 p-3.5 text-xs">
                  <StatusBadge
                    label={photo.is_safe ? 'TERTIB / SAFE' : 'PELANGGARAN / UNSAFE'}
                    variant={photo.is_safe ? 'success' : 'danger'}
                  />
                  <p className="font-semibold text-ink">{photo.kategori}</p>
                  <p className="text-muted">
                    <strong>Plat OCR:</strong>{' '}
                    <code className="rounded bg-subtle px-1 py-0.5 font-mono text-ink">
                      {photo.ocr_text || '-'}
                    </code>
                  </p>
                  <p className="text-[11px] text-muted">
                    {photo.provider} • {photo.processing_time_ms ?? 0} ms
                  </p>
                  <p className="line-clamp-2 text-[11px] text-muted">{photo.caption}</p>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-line p-8 text-center text-xs text-muted">
          Belum ada foto dalam koleksi yang sesuai filter. Lakukan analisis citra di Tab Live
          Stream & Monitoring.
        </div>
      )}
    </div>
  );
}
