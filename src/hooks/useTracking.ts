import { useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';

export type TrackingEventType = 'PAGE_VIEW' | 'FLIGHT_SEARCH' | 'OUTBOUND_LINK_CLICK';

interface TrackingEvent {
  type: TrackingEventType;
  path: string;
  data?: any;
}

export function useTracking() {
  const pathname = usePathname();

  const trackEvent = useCallback((type: TrackingEventType, data?: any) => {
    try {
      fetch('/api/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type,
          path: pathname,
          data,
          clientTimestamp: new Date().toISOString(),
        }),
      }).catch((err) => console.error('Failed to send tracking event', err));
    } catch (err) {
      console.error('Tracking Error:', err);
    }
  }, [pathname]);

  // Track page views automatically
  useEffect(() => {
    trackEvent('PAGE_VIEW');
  }, [pathname, trackEvent]);

  return { trackEvent };
}
