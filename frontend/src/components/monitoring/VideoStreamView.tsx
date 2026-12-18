import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BellRing, Loader2, Play, Square, Upload } from 'lucide-react';
import { useLiveAlerts } from '../../hooks/useLiveAlerts';
import { useWebcam } from '../../hooks/useWebcam';
import { alertItemVariants } from '../../lib/motion';
import { useConfigStore, useMonitoringStore } from '../../store';
import { StatusBadge } from '../common/StatusBadge';

export function VideoStreamView() {
  const sourceType = useMonitoringStore((s) => s.sourceType);
  const isStreaming = useMonitoringStore((s) => s.isStreaming);
  const sseStatus = useMonitoringStore((s) => s.sseStatus);
  const uploadedVideoId = useMonitoringStore((s) => s.uploadedVideoId);
  const uploadedVideoName = useMonitoringStore((s) => s.uploadedVideoName);
  const isUploadingVideo = useMonitoringStore((s) => s.isUploadingVideo);
  const fps = useMonitoringStore((s) => s.fps);
  const recentAlerts = useMonitoringStore((s) => s.recentAlerts);
  const webcamAnnotatedFrame = useMonitoringStore((s) => s.webcamAnnotatedFrame);
  const setStreaming = useMonitoringStore((s) => s.setStreaming);
  const uploadVideo = useMonitoringStore((s) => s.uploadVideo);
  const sendWebcamFrame = useMonitoringStore((s) => s.sendWebcamFrame);

  const lineRatio = useConfigStore((s) => s.line_ratio);
  const isWebcamMode = sourceType === 'webcam_live';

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

  const mjpegUrl =
    sourceType === 'demo_video'
      ? `/api/stream/video?source=demo&line_ratio=${lineRatio}`
      : uploadedVideoId
        ? `/api/stream/video?source=uploaded&video_id=${encodeURIComponent(uploadedVideoId)}&line_ratio=${lineRatio}`
        : null;

  const canStart =
    sourceType === 'demo_video' ||
    sourceType === 'webcam_live' ||
    (sourceType === 'upload_video' && Boolean(uploadedVideoId));

  return (
    <div className="space-y-4">
      {/* Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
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
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            FPS: <strong className="font-mono text-slate-800 dark:text-slate-100">{fps.toFixed(1)}</strong>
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
              <img
                src={mjpegUrl}
                alt="Live Traffic Stream"
                className="h-full w-full object-contain"
              />
            ) : (
              <p className="px-4 text-center text-xs text-slate-400">
                {sourceType === 'upload_video' && !uploadedVideoId
                  ? 'Unggah berkas video terlebih dahulu, lalu mulai pemantauan.'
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
    </div>
  );
}
