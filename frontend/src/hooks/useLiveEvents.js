import { useEffect, useRef, useState } from 'react';

const BASE_API = import.meta.env.VITE_API_URL || '/api';

export function useLiveEvents(enabled, onEvent) {
  const [connected, setConnected] = useState(false);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!enabled) {
      setConnected(false);
      return;
    }
    const token = localStorage.getItem('cropwise_token');
    if (!token) return;

    const url = `${BASE_API}/events?token=${encodeURIComponent(token)}`;
    let es;
    try {
      es = new EventSource(url);
    } catch {
      return;
    }

    const handleNamed = (e) => {
      try {
        const data = JSON.parse(e.data);
        onEventRef.current?.(data);
      } catch {
        // ignore malformed frame
      }
    };

    es.addEventListener('connected', () => setConnected(true));
    const events = [
      'batch_created',
      'batch_updated',
      'batch_rescued',
      'spoilage_alert',
      'alert_created',
      'alert_supplied',
      'quote_created',
      'quote_updated',
      'order_created',
      'order_updated',
      'advisory_broadcast',
      'dispute_updated',
      'user_updated',
    ];
    events.forEach((evt) => es.addEventListener(evt, handleNamed));

    es.onerror = () => {
      setConnected(false);
    };

    return () => {
      es.close();
      setConnected(false);
    };
  }, [enabled]);

  return connected;
}
