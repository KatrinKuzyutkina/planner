import { useCallback, useEffect, useState } from 'react';
import {
  getSubscriptionInfo as apiGetSubscriptionInfo,
  getAdminUsers as apiGetAdminUsers,
  getAdminSubscriptionPurchases as apiGetAdminSubscriptionPurchases,
} from '../api/admin.api';
import useAdminWebSocket from '../websockets/useAdminWebSocket';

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
        apiGetAdminSubscriptionPurchases(20),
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

  const handleSubscriptionPurchased = useCallback(() => {
    loadAdminData();
  }, []);

  useAdminWebSocket(currentUser, {
    onSubscriptionPurchased: (payload) => {
      setAdminNotifications((prev) => [payload, ...prev].slice(0, 20));
      handleSubscriptionPurchased();
    },
    setStatus: setAdminWsStatus,
  });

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
    loadAdminData,
  };
}
