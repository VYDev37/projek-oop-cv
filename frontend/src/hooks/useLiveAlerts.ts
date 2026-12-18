import { useEffect } from 'react';
import { LiveAlertsEventSchema } from '../schemas';
import { useMonitoringStore } from '../store';

export function useLiveAlerts(enabled: boolean): void {
  const pushLiveAlerts = useMonitoringStore((state) => state.pushLiveAlerts);
  const setSseStatus = useMonitoringStore((state) => state.setSseStatus);

  useEffect(() => {
    if (!enabled) {
      setSseStatus('idle');
      return;
    }

    const eventSource = new EventSource('/api/stream/alerts');

    eventSource.onopen = () => {
      setSseStatus('connected');
    };

    eventSource.onerror = () => {
      setSseStatus('reconnecting');
    };

    eventSource.onmessage = (event) => {
      try {
        const raw: unknown = JSON.parse(event.data);
        const parsed = LiveAlertsEventSchema.safeParse(raw);
        if (parsed.success) {
          setSseStatus('connected');
          pushLiveAlerts(parsed.data);
        }
      } catch {
        // ignore malformed SSE chunk
      }
    };

    return () => {
      eventSource.close();
      setSseStatus('idle');
    };
  }, [enabled, pushLiveAlerts, setSseStatus]);
}
