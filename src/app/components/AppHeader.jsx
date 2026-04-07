import React from 'react';

export default function AppHeader({
  currentUser,
  onOpenAssistant,
  onOpenSettings,
  onLogout,
  onToggleBgPicker
}) {
  return (
    <>
      <div style={{ position: 'absolute', top: 20, right: 20, display: 'flex', gap: 8, zIndex: 2002 }}>
        <button
          onClick={onOpenAssistant}
          style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #c8d4f2', background: '#edf2ff', color: '#2f4fb6', cursor: 'pointer', fontWeight: 600 }}
        >
          AI помощник
        </button>
        <button onClick={onOpenSettings} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc', background: '#e6d6ea', color: '#5a2c63', cursor: 'pointer' }} title="Настройки">
          👤 {currentUser?.username}
        </button>
        <button onClick={onLogout} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ccc', background: '#e6d6ea', color: '#5a2c63', cursor: 'pointer' }}>
          Выйти
        </button>
      </div>

      <div style={{ position: 'absolute', top: 60, right: 20, zIndex: 2001 }}>
        <button
          className="bg-color-picker"
          onClick={onToggleBgPicker}
          style={{ minWidth: 'auto', padding: '6px 32px', background: '#e6d6ea', color: '#5a2c63' }}
        >
          Изменить фон
        </button>
      </div>
    </>
  );
}
