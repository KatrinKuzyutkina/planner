function registrationPasswordError(authMode, password) {
  if (authMode === 'register' && (!password || password.length < 8)) {
    return 'Пароль должен быть не менее 8 символов';
  }
  return '';
}

export default registrationPasswordError;
