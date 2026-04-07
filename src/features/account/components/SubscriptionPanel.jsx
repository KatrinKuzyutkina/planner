import React from 'react';

const fallbackPlans = [
  { id: 'pro', title: 'Pro', price: 499, currency: 'RUB', durationDays: 30 },
  { id: 'team', title: 'Team', price: 1290, currency: 'RUB', durationDays: 90 }
];

function formatDate(value) {
  if (!value) return 'не активна';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'не активна';
  return date.toLocaleString('ru-RU');
}

export default function SubscriptionPanel({ subscription, plans, isPurchasing, onPurchase }) {
  const activePlans = Array.isArray(plans) && plans.length ? plans : fallbackPlans;

  return (
    <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid #ececec' }}>
      <h4 style={{ marginTop: 0, marginBottom: 10 }}>Подписка</h4>
      <div style={{ marginBottom: 12, padding: 12, borderRadius: 8, background: '#f8f6ff' }}>
        <div><strong>Текущий план:</strong> {subscription?.plan || 'free'}</div>
        <div><strong>Статус:</strong> {subscription?.status || 'inactive'}</div>
        <div><strong>Действует до:</strong> {formatDate(subscription?.expiresAt)}</div>
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        {activePlans.map((plan) => (
          <div
            key={plan.id}
            style={{
              border: '1px solid #ddd',
              borderRadius: 10,
              padding: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12
            }}
          >
            <div>
              <div style={{ fontWeight: 700 }}>{plan.title}</div>
              <div style={{ fontSize: 13, color: '#666' }}>
                {plan.durationDays} дней, {plan.price} {plan.currency}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onPurchase(plan.id)}
              disabled={isPurchasing}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                border: 'none',
                background: '#c7c3dc',
                color: '#5a2c63',
                cursor: isPurchasing ? 'default' : 'pointer',
                fontWeight: 600
              }}
            >
              {isPurchasing ? 'Покупка...' : 'Купить'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
