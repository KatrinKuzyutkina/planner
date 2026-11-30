import historyForApi from './historyForApi';

test('Б24 в запрос уходят десять последних сообщений пользователя и помощника', () => {
  const messages = Array.from({ length: 12 }, (_, index) => ({
    role: index % 2 === 0 ? 'user' : 'assistant',
    content: `m${index}`,
  }));
  const history = historyForApi(messages);
  expect(history).toHaveLength(10);
  expect(history[0].content).toBe('m2');
  expect(history[9].content).toBe('m11');
});

test('Б25 старое сообщение и роль system не уходят в запрос', () => {
  const messages = Array.from({ length: 11 }, (_, index) => ({
    role: index % 2 === 0 ? 'user' : 'assistant',
    content: `m${index}`,
  }));
  messages.push({ role: 'system', content: 'скрыто' });
  const history = historyForApi(messages);
  expect(history.some((message) => message.role === 'system')).toBe(false);
  expect(history.some((message) => message.content === 'm0')).toBe(false);
});
