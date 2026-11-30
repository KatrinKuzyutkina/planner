import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import AuthScreen from './components/AuthScreen';
import registrationPasswordError from './registration-password';

function RegistrationHarness({ register }) {
  const [username, setUsername] = useState('kate');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const onSubmit = (event) => {
    event.preventDefault();
    const message = registrationPasswordError('register', password);
    if (message) {
      setError(message);
      return;
    }
    register(username, password);
  };

  return (
    <AuthScreen
      authMode="register"
      authUsername={username}
      authPassword={password}
      authError={error}
      onSubmit={onSubmit}
      onUsernameChange={(event) => setUsername(event.target.value)}
      onPasswordChange={(event) => setPassword(event.target.value)}
      onToggleMode={() => {}}
    />
  );
}

test('Б14 пароль из 8 символов уходит на регистрацию', async () => {
  const register = jest.fn();
  render(<RegistrationHarness register={register} />);
  await userEvent.type(screen.getByPlaceholderText('Пароль'), '12345678');
  await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
  expect(screen.queryByText('Пароль должен быть не менее 8 символов')).not.toBeInTheDocument();
  expect(register).toHaveBeenCalledWith('kate', '12345678');
});

test('Б15 короткий пароль не уходит на регистрацию', async () => {
  const register = jest.fn();
  render(<RegistrationHarness register={register} />);
  await userEvent.type(screen.getByPlaceholderText('Пароль'), '1234567');
  await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
  expect(screen.getByText('Пароль должен быть не менее 8 символов')).toBeInTheDocument();
  expect(register).not.toHaveBeenCalled();
});
