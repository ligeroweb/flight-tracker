import { useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from './useAuth';

export type TrackingEventType = 'PAGE_VIEW' | 'FLIGHT_SEARCH' | 'OUTBOUND_LINK_CLICK';

interface TrackingEvent {
  type: TrackingEventType;
  path: string;
  data?: any;
}

export function useTracking() {
  const pathname = usePathname();
  const { user } = useAuth();

  const trackEvent = useCallback((type: TrackingEventType, data?: any) => {
    if (!user) return; // Don't track until we have a user

    try {
      fetch('/api/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type,
          path: pathname,
          userId: user.id,
          data,
          clientTimestamp: new Date().toISOString(),
        }),
      }).catch((err) => console.error('Failed to send tracking event', err));
    } catch (err) {
      console.error('Tracking Error:', err);
    }
  }, [pathname, user]);

  // Track page views automatically
  useEffect(() => {
    if (user) {
      trackEvent('PAGE_VIEW');
    }
  }, [pathname, user, trackEvent]);

  return { trackEvent };
}
