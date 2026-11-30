import { useEffect } from 'react';
import { getToken } from '../api/http-client';

export default function useAdminWebSocket(currentUser, { onSubscriptionPurchased, setStatus }) {
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'admin') {
      setStatus?.('offline');
      return undefined;
    }

    const token = getToken();
    if (!token) {
      setStatus?.('offline');
      return undefined;
    }

    const wsUrl = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://localhost:3001/ws?token=${encodeURIComponent(token)}`;
    const socket = new WebSocket(wsUrl);

    setStatus?.('connecting');
    socket.onopen = () => setStatus?.('connected');
    socket.onerror = () => setStatus?.('error');
    socket.onclose = () => setStatus?.('offline');
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message?.type === 'subscription:purchased' && message.payload) {
          onSubscriptionPurchased?.(message.payload);
        }
      } catch (_) {}
    };

    return () => {
      socket.close();
    };
  }, [currentUser, onSubscriptionPurchased, setStatus]);
}
