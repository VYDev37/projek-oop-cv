import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  BellRing,
  Cpu,
  Link2,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  ScanSearch,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { useLiveAlerts } from '../../hooks/useLiveAlerts';
import { useWebcam } from '../../hooks/useWebcam';
import { alertItemVariants } from '../../lib/motion';
import { useConfigStore, useMonitoringStore } from '../../store';
import { StatusBadge } from '../common/StatusBadge';

export function VideoStreamView() {
  const sourceType = useMonitoringStore((s) => s.sourceType);
  const isStreaming = useMonitoringStore((s) => s.isStreaming);
  const isPaused = useMonitoringStore((s) => s.isPaused);
  const sseStatus = useMonitoringStore((s) => s.sseStatus);
  const uploadedVideoId = useMonitoringStore((s) => s.uploadedVideoId);
  const uploadedVideoName = useMonitoringStore((s) => s.uploadedVideoName);
  const registeredStreamId = useMonitoringStore((s) => s.registeredStreamId);
  const registeredStreamLabel = useMonitoringStore((s) => s.registeredStreamLabel);
  const isUploadingVideo = useMonitoringStore((s) => s.isUploadingVideo);
  const isRegisteringUrl = useMonitoringStore((s) => s.isRegisteringUrl);
  const isSnapshotScanning = useMonitoringStore((s) => s.isSnapshotScanning);
  const snapshotResult = useMonitoringStore((s) => s.snapshotResult);
  const streamError = useMonitoringStore((s) => s.streamError);
  const streamSessionKey = useMonitoringStore((s) => s.streamSessionKey);
  const fps = useMonitoringStore((s) => s.fps);
  const aiQueueSize = useMonitoringStore((s) => s.aiQueueSize);
  const recentAlerts = useMonitoringStore((s) => s.recentAlerts);
  const webcamAnnotatedFrame = useMonitoringStore((s) => s.webcamAnnotatedFrame);

  const setStreaming = useMonitoringStore((s) => s.setStreaming);
  const togglePause = useMonitoringStore((s) => s.togglePause);
  const uploadVideo = useMonitoringStore((s) => s.uploadVideo);
  const registerStreamUrl = useMonitoringStore((s) => s.registerStreamUrl);
  const scanCurrentSnapshot = useMonitoringStore((s) => s.scanCurrentSnapshot);
  const setStreamError = useMonitoringStore((s) => s.setStreamError);
  const reconnectStream = useMonitoringStore((s) => s.reconnectStream);
  const clearSnapshotResult = useMonitoringStore((s) => s.clearSnapshotResult);
  const sendWebcamFrame = useMonitoringStore((s) => s.sendWebcamFrame);

  const lineRatio = useConfigStore((s) => s.line_ratio);
  const isWebcamMode = sourceType === 'webcam_live';

  const [urlInput, setUrlInput] = useState('');

  useLiveAlerts(isStreaming && !isWebcamMode);

  const { videoRef, isActive, cameraError, startCamera, stopCamera, captureBlob } =
    useWebcam();

  // Loop kirim frame webcam ke backend saat webcam_live aktif & streaming
  useEffect(() => {
    if (!isWebcamMode || !isStreaming || !isActive) return;

    let cancelled = false;
    let consecutiveFailures = 0;

    const tick = async () => {
      if (cancelled) return;
      const blob = await captureBlob();
      if (blob && !cancelled) {
        const ok = await sendWebcamFrame(blob, lineRatio);
        if (ok) {
          consecutiveFailures = 0;
        } else {
          consecutiveFailures += 1;
          if (consecutiveFailures >= 3) {
            setStreaming(false);
            stopCamera();
            return;
          }
        }
      }
      if (!cancelled) {
        window.setTimeout(() => void tick(), 350);
      }
    };

    const timer = window.setTimeout(() => void tick(), 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    isWebcamMode,
    isStreaming,
    isActive,
    captureBlob,
    sendWebcamFrame,
    lineRatio,
    setStreaming,
    stopCamera,
  ]);

  useEffect(() => {
    if (!isWebcamMode) {
      stopCamera();
    }
  }, [isWebcamMode, stopCamera]);

  const handleToggleStream = async () => {
    if (isStreaming) {
      setStreaming(false);
      if (isWebcamMode) stopCamera();
      return;
    }

    if (isWebcamMode) {
      await startCamera();
    }
    setStreaming(true);
  };

  const handleRegisterUrl = async () => {
    if (!urlInput.trim() || isRegisteringUrl) return;
    await registerStreamUrl(urlInput);
  };

  const mjpegUrl =
    sourceType === 'demo_video'
      ? `/api/stream/video?source=demo&line_ratio=${lineRatio}&session=${streamSessionKey}`
      : sourceType === 'upload_video' && uploadedVideoId
        ? `/api/stream/video?source=uploaded&video_id=${encodeURIComponent(uploadedVideoId)}&line_ratio=${lineRatio}&session=${streamSessionKey}`
        : sourceType === 'stream_url' && registeredStreamId
          ? `/api/stream/video?source=url&stream_id=${encodeURIComponent(registeredStreamId)}&line_ratio=${lineRatio}&session=${streamSessionKey}`
          : null;

  const canStart =
    sourceType === 'demo_video' ||
    sourceType === 'webcam_live' ||
    (sourceType === 'upload_video' && Boolean(uploadedVideoId)) ||
    (sourceType === 'stream_url' && Boolean(registeredStreamId));

  return (
    <div className="space-y-4">
      {/* Control Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        {sourceType === 'stream_url' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[240px] flex-1">
              <Link2 className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleRegisterUrl();
                  }
                }}
                placeholder="Masukkan URL CCTV / Stream (rtsp://... atau https://...)"
                aria-label="URL Stream CCTV"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <button
              type="button"
              disabled={!urlInput.trim() || isRegisteringUrl}
              onClick={() => void handleRegisterUrl()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {isRegisteringUrl && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Hubungkan URL
            </button>
            {registeredStreamLabel && (
              <StatusBadge
                label={`Terdaftar: ${registeredStreamLabel}`}
                variant="info"
                className="max-w-[260px] truncate font-mono text-[10px]"
              />
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {sourceType === 'upload_video' && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                {isUploadingVideo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>{uploadedVideoName ?? 'Unggah Video (MP4/AVI/MOV)'}</span>
                <input
                  type="file"
                  accept="video/mp4,video/avi,video/quicktime,.mp4,.avi,.mov"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void uploadVideo(file);
                  }}
                />
              </label>
            )}

            <button
              type="button"
              disabled={!canStart}
              onClick={() => void handleToggleStream()}
              className={
                isStreaming
                  ? 'inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700'
                  : 'inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50'
              }
            >
              {isStreaming ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  Hentikan Pemantauan
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Mulai Pemantauan Video
                </>
              )}
            </button>

            {isStreaming && !isWebcamMode && (
              <button
                type="button"
                onClick={() => void togglePause()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {isPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-emerald-500" />
                    Lanjutkan
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-amber-500" />
                    Jeda
                  </>
                )}
              </button>
            )}

            {isStreaming && (
              <button
                type="button"
                disabled={isSnapshotScanning}
                onClick={() => void scanCurrentSnapshot()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70"
              >
                {isSnapshotScanning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ScanSearch className="h-3.5 w-3.5" />
                )}
                Snapshot & Scan AI
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-800">
              <Cpu className="h-3 w-3 text-blue-500" />
              Antrean AI:{' '}
              <strong className="font-mono text-slate-800 dark:text-slate-100">
                {aiQueueSize}
              </strong>
            </span>
            <span>•</span>
            <span>
              FPS:{' '}
              <strong className="font-mono text-slate-800 dark:text-slate-100">
                {fps.toFixed(1)}
              </strong>
            </span>
            <span>•</span>
            <span>
              Garis Hitung:{' '}
              <strong className="font-mono text-slate-800 dark:text-slate-100">
                {Math.round(lineRatio * 100)}%
              </strong>
            </span>
          </div>
        </div>
      </div>

      {cameraError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
          {cameraError}
        </div>
      )}

      {/* Stream + Live Alerts Feed */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-slate-950">
            {isWebcamMode ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={webcamAnnotatedFrame ? 'hidden' : 'h-full w-full object-contain'}
                />
                {webcamAnnotatedFrame && (
                  <img
                    src={webcamAnnotatedFrame}
                    alt="Webcam teranotasi"
                    className="h-full w-full object-contain"
                  />
                )}
                {!isStreaming && (
                  <p className="absolute text-xs text-slate-400">
                    Klik &ldquo;Mulai Pemantauan Video&rdquo; untuk mengaktifkan webcam
                  </p>
                )}
              </>
            ) : isStreaming && mjpegUrl ? (
              <>
                <img
                  key={streamSessionKey}
                  src={mjpegUrl}
                  alt="Live Traffic Stream"
                  onLoad={() => {
                    if (streamError) setStreamError(null);
                  }}
                  onError={() =>
                    setStreamError(
                      'Aliran video terputus atau sumber stream tidak dapat dibuka.'
                    )
                  }
                  className="h-full w-full object-contain"
                />
                {isPaused && !streamError && (
                  <div className="absolute top-3 left-3">
                    <StatusBadge label="Dijeda" variant="warning" />
                  </div>
                )}
                {streamError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/85 p-4 text-center">
                    <AlertTriangle className="h-7 w-7 text-amber-400" />
                    <p className="max-w-xs text-xs text-slate-200">{streamError}</p>
                    <button
                      type="button"
                      onClick={reconnectStream}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Sambung Ulang
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="px-4 text-center text-xs text-slate-400">
                {sourceType === 'upload_video' && !uploadedVideoId
                  ? 'Unggah berkas video terlebih dahulu, lalu mulai pemantauan.'
                  : sourceType === 'stream_url' && !registeredStreamId
                    ? 'Masukkan dan hubungkan URL stream CCTV terlebih dahulu.'
                    : 'Klik "Mulai Pemantauan Video" untuk memulai stream real-time.'}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
              <BellRing className="h-4 w-4 text-rose-500" />
              Umpan Pelanggaran Langsung
            </h3>
            {isStreaming && !isWebcamMode && sseStatus !== 'idle' && (
              <StatusBadge
                label={sseStatus === 'connected' ? 'SSE Aktif' : 'Menghubungkan ulang...'}
                variant={sseStatus === 'connected' ? 'success' : 'warning'}
              />
            )}
          </div>

          {recentAlerts.length > 0 ? (
            <div className="space-y-2.5">
              <AnimatePresence initial={false} mode="popLayout">
                {recentAlerts.slice(0, 4).map((alert) => (
                  <motion.div
                    key={`${alert.id}-${alert.timestamp}`}
                    layout="position"
                    variants={alertItemVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs transition-shadow hover:shadow-xs dark:border-rose-900/60 dark:bg-rose-950/30"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <StatusBadge label={alert.violation_type} variant="danger" />
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {alert.timestamp}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200">
                      <strong>Kendaraan:</strong> {alert.vehicle_type} (Track #{alert.track_id})
                    </p>
                    <p className="text-slate-700 dark:text-slate-200">
                      <strong>Plat Nomor (OCR):</strong>{' '}
                      <code className="rounded bg-slate-900/10 px-1 py-0.5 font-mono dark:bg-white/10">
                        {alert.license_plate}
                      </code>
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Keparahan:</strong> {alert.severity} | <strong>Tindakan:</strong>{' '}
                      {alert.recommended_action}
                    </p>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              Belum ada pelanggaran terdeteksi pada aliran saat ini.
            </div>
          )}
        </div>
      </div>

      {/* Snapshot & Scan AI Result Card */}
      {snapshotResult && (
        <div className="rounded-xl border border-blue-200 bg-white p-4 dark:border-blue-900/60 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Hasil Snapshot & Scan AI
              </h3>
              <StatusBadge
                label={`${snapshotResult.summary.total_vehicles} Kendaraan • ${snapshotResult.summary.total_violations} Pelanggaran`}
                variant={snapshotResult.summary.total_violations > 0 ? 'danger' : 'success'}
              />
            </div>
            <button
              type="button"
              onClick={clearSnapshotResult}
              aria-label="Tutup hasil snapshot"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-12">
            {snapshotResult.annotated_image_url && (
              <div className="overflow-hidden rounded-lg bg-slate-950 md:col-span-5">
                <img
                  src={snapshotResult.annotated_image_url}
                  alt="Hasil Snapshot Scan AI"
                  className="h-full max-h-60 w-full object-contain"
                />
              </div>
            )}
            <div className="space-y-2 text-xs md:col-span-7">
              {snapshotResult.summary.scene_summary && (
                <p className="text-slate-600 dark:text-slate-300">
                  {snapshotResult.summary.scene_summary}
                </p>
              )}
              {snapshotResult.inspections.length > 0 ? (
                <div className="space-y-2">
                  {snapshotResult.inspections.slice(0, 4).map((item) => (
                    <div
                      key={`${item.id}-${item.track_id}`}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          {item.vehicle_type} • Plat: {item.license_plate}
                        </span>
                        <StatusBadge
                          label={item.violation_detected ? item.violation_type : 'PATUH'}
                          variant={item.violation_detected ? 'danger' : 'success'}
                        />
                      </div>
                      {item.officer_notes && (
                        <p className="mt-1 text-slate-600 dark:text-slate-300">
                          {item.officer_notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 dark:text-slate-400">
                  Tidak ada kendaraan terdeteksi pada frame snapshot ini.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
