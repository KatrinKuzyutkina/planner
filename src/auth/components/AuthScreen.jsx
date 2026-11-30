import React from 'react';

export default function AuthScreen({
  authMode,
  authUsername,
  authPassword,
  authError,
  onSubmit,
  onUsernameChange,
  onPasswordChange,
  onToggleMode
}) {
  return (
    <div className="App" style={{ backgroundColor: '#ffffff', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <form onSubmit={onSubmit} style={{ background: '#fff', padding: 24, borderRadius: 12, boxShadow: '0 6px 24px rgba(0,0,0,0.08)', width: 360 }}>
        <h2 style={{ marginTop: 0, marginBottom: 16 }}>{authMode === 'login' ? 'Вход' : 'Регистрация'}</h2>
        <input
          type="text"
          placeholder="Логин"
          value={authUsername}
          onChange={onUsernameChange}
          style={{ width: '100%', padding: 10, marginBottom: 10, borderRadius: 8, border: '1px solid #ccc' }}
        />
        <input
          type="password"
          placeholder="Пароль"
          value={authPassword}
          onChange={onPasswordChange}
          style={{ width: '100%', padding: 10, marginBottom: 10, borderRadius: 8, border: '1px solid #ccc' }}
        />
        {authError && <div style={{ color: '#c00', marginBottom: 10 }}>{authError}</div>}
        <button type="submit" style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #aaa', background: '#c7c3dc', fontWeight: 'bold' }}>
          {authMode === 'login' ? 'Войти' : 'Зарегистрироваться'}
        </button>
        <div style={{ marginTop: 12, textAlign: 'center' }}>
          <button type="button" onClick={onToggleMode} style={{ background: 'transparent', border: 'none', color: '#5a2c63', cursor: 'pointer' }}>
            {authMode === 'login' ? 'Нет аккаунта? Регистрация' : 'Уже есть аккаунт? Войти'}
          </button>
        </div>
      </form>
    </div>
  );
}
