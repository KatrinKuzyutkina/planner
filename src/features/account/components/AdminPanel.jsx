import React from 'react';

function formatDate(value) {
  if (!value) return 'нет данных';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'нет данных';
  return date.toLocaleString('ru-RU');
}

export default function AdminPanel({
  users,
  notifications,
  wsStatus,
  currentUserId,
  onRoleChange
}) {
  return (
    <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid #ececec' }}>
      <h4 style={{ marginTop: 0, marginBottom: 10 }}>Админ-панель</h4>

      <div style={{ marginBottom: 14, padding: 10, borderRadius: 8, background: '#eef7ff', color: '#19476a' }}>
        WebSocket: {wsStatus}
      </div>

      <div style={{ marginBottom: 18 }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Уведомления о покупках</div>
        <div style={{ display: 'grid', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
          {notifications.length === 0 && (
            <div style={{ color: '#777', fontSize: 14 }}>Пока нет событий покупки.</div>
          )}
          {notifications.map((item) => (
            <div key={item.id || `${item.userId}-${item.purchasedAt}`} style={{ padding: 10, borderRadius: 8, background: '#fafafa', border: '1px solid #eee' }}>
              <div style={{ fontWeight: 600 }}>{item.username} купил {item.planTitle}</div>
              <div style={{ fontSize: 13, color: '#666' }}>
                {item.amount} {item.currency} • до {formatDate(item.expiresAt)}
              </div>
              <div style={{ fontSize: 12, color: '#888' }}>{formatDate(item.purchasedAt)}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Роли пользователей</div>
        <div style={{ display: 'grid', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
          {users.map((user) => {
            const nextRole = user.role === 'admin' ? 'user' : 'admin';
            return (
              <div key={user.id} style={{ padding: 10, borderRadius: 8, border: '1px solid #eee', background: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {user.username} {Number(user.id) === Number(currentUserId) ? '(вы)' : ''}
                    </div>
                    <div style={{ fontSize: 13, color: '#666' }}>
                      Роль: {user.role} • План: {user.subscription?.plan || 'free'} • Статус: {user.subscription?.status || 'inactive'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRoleChange(user.id, nextRole)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: '1px solid #d8d8d8',
                      background: '#f5f5f5',
                      cursor: 'pointer'
                    }}
                  >
                    Сделать {nextRole}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
