import { useEffect } from 'react';
import { LiveAlertsEventSchema } from '../schemas';
import { useMonitoringStore } from '../store';

export function useLiveAlerts(enabled: boolean): void {
  const pushLiveAlerts = useMonitoringStore((state) => state.pushLiveAlerts);

  useEffect(() => {
    if (!enabled) return;

    const eventSource = new EventSource('/api/stream/alerts');

    eventSource.onmessage = (event) => {
      try {
        const raw: unknown = JSON.parse(event.data);
        const parsed = LiveAlertsEventSchema.safeParse(raw);
        if (parsed.success) {
          pushLiveAlerts(parsed.data);
        }
      } catch {
        // ignore malformed SSE chunk
      }
    };

    return () => {
      eventSource.close();
    };
  }, [enabled, pushLiveAlerts]);
}
