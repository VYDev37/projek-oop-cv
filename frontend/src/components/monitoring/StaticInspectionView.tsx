import { useEffect, useState } from 'react';
import { Brain, Camera, Loader2, Search, UploadCloud } from 'lucide-react';
import { useWebcam } from '../../hooks/useWebcam';
import { cn } from '../../lib/cn';
import { useCollectionStore, useConfigStore, useMonitoringStore } from '../../store';
import { StatusBadge } from '../common/StatusBadge';

export function StaticInspectionView() {
  const sourceType = useMonitoringStore((s) => s.sourceType);
  const inspectionResult = useMonitoringStore((s) => s.inspectionResult);
  const isInspecting = useMonitoringStore((s) => s.isInspecting);
  const inspectImage = useMonitoringStore((s) => s.inspectImage);
  const fetchConfig = useConfigStore((s) => s.fetchConfig);
  const fetchStats = useCollectionStore((s) => s.fetchStats);
  const activeStrategyClass = useConfigStore((s) => s.active_strategy_class);
  const confThreshold = useConfigStore((s) => s.conf_threshold);

  const [selectedFile, setSelectedFile] = useState<Blob | null>(null);
  const [selectedName, setSelectedName] = useState<string>('foto_input.jpg');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const { videoRef, isActive, cameraError, startCamera, stopCamera, captureBlob } =
    useWebcam();

  useEffect(() => {
    if (sourceType !== 'camera_photo') {
      stopCamera();
    }
  }, [sourceType, stopCamera]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelect = (file: File | undefined) => {
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setSelectedName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleCapturePhoto = async () => {
    const blob = await captureBlob();
    if (!blob) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(blob);
    setSelectedName(`camera_snap_${Date.now()}.jpg`);
    setPreviewUrl(URL.createObjectURL(blob));
  };

  const handleRunInspection = async () => {
    if (!selectedFile) return;
    await inspectImage(selectedFile, selectedName);
    await Promise.all([fetchConfig(), fetchStats()]);
  };

  return (
    <div className="space-y-5">
      {/* Input Box */}
      <div className="rounded-xl border border-line bg-card p-5">
        {sourceType === 'upload_photo' ? (
          <div className="grid gap-5 md:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-canvas p-6 text-center transition-colors hover:border-accent hover:bg-accent-soft">
              <UploadCloud className="mb-2 h-8 w-8 text-accent" />
              <span className="text-sm font-semibold text-ink">
                Pilih Berkas Foto Kendaraan / Pengendara
              </span>
              <span className="mt-1 text-xs text-muted">
                Format JPG, JPEG, atau PNG
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />
            </label>

            <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-canvas p-3">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={selectedName}
                  className="max-h-64 rounded-lg object-contain"
                />
              ) : (
                <p className="text-xs text-muted">Pratinjau foto akan muncul di sini</p>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-line bg-canvas">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="aspect-video w-full object-cover"
                />
              </div>
              {cameraError && (
                <p className="text-xs text-danger">{cameraError}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {!isActive ? (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Aktifkan Kamera
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleCapturePhoto()}
                      className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Ambil Jepretan
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="rounded-lg border border-line bg-card px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-subtle"
                    >
                      Matikan Kamera
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-canvas p-3">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Hasil jepretan kamera"
                  className="max-h-64 rounded-lg object-contain"
                />
              ) : (
                <p className="text-xs text-muted">
                  Ambil foto dari kamera untuk memulai inspeksi
                </p>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <span className="text-xs text-muted">
            Engine aktif: <strong className="text-ink">{activeStrategyClass}</strong>
          </span>
          <button
            type="button"
            disabled={!selectedFile || isInspecting}
            onClick={() => void handleRunInspection()}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-on-accent shadow-xs transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isInspecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menganalisis Citra...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Proses Inspeksi ETLE (Deteksi & AI)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Inspection Result */}
      {inspectionResult && (
        <div className="space-y-4">
          <div className="rounded-xl border border-good-line bg-good-soft px-4 py-3 text-xs text-good">
            <strong>Inspeksi Selesai ({inspectionResult.summary.analysis_mode})!</strong>{' '}
            Terdeteksi {inspectionResult.summary.total_vehicles} kendaraan,{' '}
            {inspectionResult.summary.total_violations} pelanggaran. Hasil otomatis disimpan ke
            Koleksi!
          </div>

          {inspectionResult.summary.scene_summary && (
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-accent-soft px-4 py-3 text-xs text-ink">
              <Brain className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <div>
                <strong>Ringkasan Adegan Gemini (Full-Image):</strong>{' '}
                {inspectionResult.summary.scene_summary}
              </div>
            </div>
          )}

          {inspectionResult.oop_warning && (
            <div className="rounded-xl border border-caution-line bg-caution-soft px-4 py-3 text-xs text-caution">
              Catatan integrasi OOP: {inspectionResult.oop_warning}
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-line bg-card p-4 lg:col-span-7">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
                Hasil Deteksi & Anotasi Bounding Box
              </h3>
              {inspectionResult.annotated_image_url ? (
                <img
                  src={inspectionResult.annotated_image_url}
                  alt="Hasil deteksi teranotasi"
                  className="w-full rounded-lg border border-line object-contain"
                />
              ) : (
                <p className="text-xs text-muted">Gambar teranotasi tidak tersedia.</p>
              )}
            </div>

            <div className="space-y-3 lg:col-span-5">
              <h3 className="text-sm font-bold text-ink">
                Hasil Investigasi Tiap Kendaraan
              </h3>

              {inspectionResult.inspections.length > 0 ? (
                inspectionResult.inspections.map((item) => {
                  const isViol = item.violation_detected;
                  return (
                    <div
                      key={`${item.id}-${item.track_id}`}
                      className={cn(
                        'rounded-xl border p-4 text-xs shadow-xs',
                        isViol
                          ? 'border-danger-line bg-danger-soft'
                          : 'border-good-line bg-good-soft'
                      )}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <StatusBadge
                          label={isViol ? 'TILANG ELEKTRONIK' : 'PATUH ATURAN'}
                          variant={isViol ? 'danger' : 'success'}
                        />
                        <span className="text-[11px] text-muted">
                          ID #{item.track_id} • {item.analysis_source}
                        </span>
                      </div>
                      <dl className="space-y-1 text-ink">
                        {item.rider_role_description && (
                          <div>
                            <dt className="inline font-semibold">Posisi/Ciri: </dt>
                            <dd className="inline">{item.rider_role_description}</dd>
                          </div>
                        )}
                        <div>
                          <dt className="inline font-semibold">Kendaraan: </dt>
                          <dd className="inline uppercase">{item.vehicle_type}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold">Plat Nomor (OCR/AI): </dt>
                          <dd className="inline">
                            <code className="rounded bg-card/70 px-1.5 py-0.5 font-mono">
                              {item.license_plate}
                            </code>
                          </dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold">Status Helm: </dt>
                          <dd className="inline">{item.helmet_status}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold">Keparahan: </dt>
                          <dd className="inline">
                            {item.severity} | <strong>Tindakan:</strong> {item.recommended_action}
                          </dd>
                        </div>
                        {item.violation_reasons.length > 0 && (
                          <div className="text-danger">
                            <dt className="inline font-semibold">Alasan: </dt>
                            <dd className="inline">{item.violation_reasons.join('; ')}</dd>
                          </div>
                        )}
                        <div className="pt-1 text-muted">
                          <dt className="inline font-semibold">Catatan: </dt>
                          <dd className="inline">{item.officer_notes}</dd>
                        </div>
                      </dl>
                    </div>
                  );
                })
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl border border-caution-line bg-caution-soft p-4 text-xs text-caution">
                    Tidak ada kendaraan terdeteksi oleh YOLO (confidence ≥{' '}
                    {confThreshold.toFixed(2)}) maupun Gemini Full-Image. Turunkan slider{' '}
                    <strong>YOLO Confidence</strong> di panel kiri ke 0.20–0.25 bila perlu.
                  </div>

                  {inspectionResult.oop_result && (
                    <div
                      className={cn(
                        'rounded-xl border p-4 text-xs',
                        inspectionResult.oop_result.is_safe
                          ? 'border-good-line bg-good-soft'
                          : 'border-danger-line bg-danger-soft'
                      )}
                    >
                      <StatusBadge
                        label={
                          inspectionResult.oop_result.is_safe
                            ? 'TERTIB / SAFE'
                            : 'PELANGGARAN / UNSAFE'
                        }
                        variant={inspectionResult.oop_result.is_safe ? 'success' : 'danger'}
                        className="mb-2"
                      />
                      <div className="space-y-1 text-ink">
                        <p>
                          <strong>Engine Analisis:</strong> {inspectionResult.oop_result.provider}
                        </p>
                        <p>
                          <strong>Kategori:</strong> {inspectionResult.oop_result.kategori}
                        </p>
                        <p>
                          <strong>Teks / Plat Terbaca:</strong>{' '}
                          <code>{inspectionResult.oop_result.ocr_text || '-'}</code>
                        </p>
                        <p>
                          <strong>Objek Terdeteksi:</strong>{' '}
                          {inspectionResult.oop_result.objects.join(', ')}
                        </p>
                        <p>
                          <strong>Keterangan:</strong> {inspectionResult.oop_result.caption}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
