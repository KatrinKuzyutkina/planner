function historyForApi(messages) {
  return (messages || [])
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .slice(-10)
    .map((message) => ({ role: message.role, content: message.content }));
}

export default historyForApi;
