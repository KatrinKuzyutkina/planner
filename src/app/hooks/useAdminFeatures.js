import { useEffect, useState } from 'react';
import {
  getToken as apiGetToken,
  getSubscriptionInfo as apiGetSubscriptionInfo,
  getAdminUsers as apiGetAdminUsers,
  getAdminSubscriptionPurchases as apiGetAdminSubscriptionPurchases
} from '../../shared/api/client';

export default function useAdminFeatures(currentUser) {
  const [subscriptionPlans, setSubscriptionPlans] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminNotifications, setAdminNotifications] = useState([]);
  const [adminWsStatus, setAdminWsStatus] = useState('offline');

  const loadSubscriptionState = async () => {
    try {
      const data = await apiGetSubscriptionInfo();
      setSubscriptionPlans(data?.plans || []);
    } catch (error) {
      console.error('Ошибка загрузки подписки:', error);
    }
  };

  const loadAdminData = async () => {
    try {
      const [usersData, purchasesData] = await Promise.all([
        apiGetAdminUsers(),
        apiGetAdminSubscriptionPurchases(20)
      ]);
      setAdminUsers(usersData?.users || []);
      setAdminNotifications(purchasesData?.purchases || []);
    } catch (error) {
      console.error('Ошибка загрузки админ-данных:', error);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    loadSubscriptionState();
    if (currentUser.role === 'admin') {
      loadAdminData();
    } else {
      setAdminUsers([]);
      setAdminNotifications([]);
      setAdminWsStatus('offline');
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'admin') return undefined;

    const token = apiGetToken();
    if (!token) return undefined;

    const wsUrl = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://localhost:3001/ws?token=${encodeURIComponent(token)}`;
    const socket = new WebSocket(wsUrl);

    setAdminWsStatus('connecting');

    socket.onopen = () => setAdminWsStatus('connected');
    socket.onerror = () => setAdminWsStatus('error');
    socket.onclose = () => setAdminWsStatus('offline');
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message?.type === 'subscription:purchased' && message.payload) {
          setAdminNotifications((prev) => [message.payload, ...prev].slice(0, 20));
          loadAdminData();
        }
      } catch (_) {}
    };

    return () => {
      socket.close();
    };
  }, [currentUser]);

  return {
    subscriptionPlans,
    setSubscriptionPlans,
    adminUsers,
    adminNotifications,
    adminWsStatus,
    setAdminUsers,
    setAdminNotifications,
    setAdminWsStatus,
    loadSubscriptionState,
    loadAdminData
  };
}
