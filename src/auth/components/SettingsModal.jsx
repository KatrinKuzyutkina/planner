import React from 'react';
import SubscriptionPanel from './SubscriptionPanel';
import AdminPanel from './AdminPanel';

export default function SettingsModal({
  isOpen,
  currentUser,
  editUsername,
  editPassword,
  onUsernameChange,
  onPasswordChange,
  onConnectTelegram,
  subscriptionPlans,
  isPurchasingSubscription,
  onPurchaseSubscription,
  adminUsers,
  adminNotifications,
  adminWsStatus,
  onAdminRoleChange,
  onClose,
  onSave
}) {
  if (!isOpen) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000 }}>
      <div style={{ width: 720, maxWidth: '94%', maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 10, padding: 18, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
        <h3 style={{ marginTop: 0 }}>Настройки</h3>
        <div style={{ marginBottom: 8 }}>Текущий пользователь: <strong>{currentUser?.username}</strong></div>
        <div style={{ marginBottom: 10, marginTop: 28 }}>
          <label style={{ display: 'block', marginBottom: 6 }}>Никнейм</label>
          <input value={editUsername} onChange={onUsernameChange} placeholder="Новый никнейм" style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #ccc' }} />
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', marginBottom: 6 }}>Новый пароль</label>
          <input value={editPassword} onChange={onPasswordChange} type="password" placeholder="Оставьте пустым, если не меняется" style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #ccc' }} />
        </div>
        <div style={{ marginBottom: 14 }}>
          <button onClick={onConnectTelegram} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: 'none', background: '#846eaf', color: '#fff', cursor: 'pointer', fontWeight: '500' }}>Подключиться к Telegram</button>
        </div>
        <SubscriptionPanel
          subscription={currentUser?.subscription}
          plans={subscriptionPlans}
          isPurchasing={isPurchasingSubscription}
          onPurchase={onPurchaseSubscription}
        />
        {currentUser?.role === 'admin' && (
          <AdminPanel
            users={adminUsers}
            notifications={adminNotifications}
            wsStatus={adminWsStatus}
            currentUserId={currentUser?.id}
            onRoleChange={onAdminRoleChange}
          />
        )}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #ccc', background: '#f5f5f5', cursor: 'pointer' }}>Отменить</button>
          <button onClick={onSave} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#c7c3dc', color: '#5a2c63', cursor: 'pointer', fontWeight: '500' }}>Сохранить</button>
        </div>
      </div>
    </div>
  );
}
