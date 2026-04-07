import React from 'react';

export default function TelegramLinkModal({ isOpen, telegramCode, onClose }) {
  if (!isOpen) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3001 }}>
      <div style={{ width: 420, maxWidth: '90%', background: '#fff', borderRadius: 10, padding: 24, boxShadow: '0 10px 30px rgba(0,0,0,0.2)', textAlign: 'center' }}>
        <h3 style={{ marginTop: 0, marginBottom: 20 }}>Подключение к Telegram</h3>
        <div style={{ marginBottom: 20 }}>
          <p style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>Ваш код подключения:</p>
          <div style={{ fontSize: 48, fontWeight: 'bold', color: '#5a2c63', fontFamily: 'monospace', letterSpacing: 8, marginBottom: 20 }}>
            {telegramCode}
          </div>
        </div>
        <div style={{ marginBottom: 20, padding: 12, background: '#f5f5f5', borderRadius: 8 }}>
          <p style={{ fontSize: 12, color: '#999', marginTop: 0 }}>Перейдите по ссылке и введите код:</p>
          <a href="https://t.me/FlowTasker_bot" target="_blank" rel="noopener noreferrer" style={{ fontSize: 16, color: '#0088cc', textDecoration: 'none', fontWeight: '500' }}>
            https://t.me/FlowTasker_bot
          </a>
        </div>
        <button onClick={onClose} style={{ width: '100%', padding: '12px', borderRadius: 8, border: 'none', background: '#c7c3dc', color: '#5a2c63', cursor: 'pointer', fontWeight: '500', fontSize: 16 }}>
          Готово
        </button>
      </div>
    </div>
  );
}
