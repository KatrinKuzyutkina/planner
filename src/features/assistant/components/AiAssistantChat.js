import React, { useEffect, useMemo, useRef, useState } from 'react';
import { askAssistant, createAssistantSession, getAssistantHistory, getAssistantSessions } from '../../../shared/api/client';

const baseStyles = {
  panel: {
    position: 'fixed',
    right: '20px',
    bottom: '20px',
    width: '380px',
    maxWidth: 'calc(100vw - 24px)',
    height: '560px',
    maxHeight: 'calc(100vh - 110px)',
    backgroundColor: '#fff',
    border: '1px solid #d9dee7',
    borderRadius: '14px',
    boxShadow: '0 12px 35px rgba(22, 35, 58, 0.15)',
    zIndex: 2000,
    display: 'flex',
    flexDirection: 'column'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    borderBottom: '1px solid #ecf0f5'
  },
  sessionRow: {
    display: 'flex',
    gap: '8px',
    padding: '8px 12px',
    borderBottom: '1px solid #ecf0f5'
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    background: '#f7f9fc'
  },
  inputWrap: {
    padding: '10px',
    borderTop: '1px solid #ecf0f5',
    display: 'flex',
    gap: '8px',
    alignItems: 'flex-end'
  }
};

export default function AiAssistantChat({ isOpen, onClose, context, projectId }) {
  const textareaRef = useRef(null);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);

  const historyForApi = useMemo(
    () =>
      messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content })),
    [messages]
  );

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    const lineHeight = 18;
    const maxHeight = lineHeight * 4 + 12;
    const nextHeight = Math.min(textarea.scrollHeight, maxHeight);
    textarea.style.height = `${nextHeight}px`;
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [input]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const loadSessions = async () => {
      setIsLoadingSessions(true);
      try {
        const data = await getAssistantSessions(typeof projectId === 'number' ? projectId : undefined);
        if (cancelled) return;

        const loadedSessions = Array.isArray(data?.sessions) ? data.sessions : [];
        setSessions(loadedSessions);

        if (loadedSessions.length > 0) {
          setActiveSessionId(loadedSessions[0].id);
        } else {
          const created = await createAssistantSession({ projectId, title: 'Новый чат' });
          if (cancelled) return;
          const newSession = created?.session;
          if (newSession?.id) {
            setSessions([newSession]);
            setActiveSessionId(newSession.id);
          }
        }
      } catch (_) {
        if (!cancelled) {
          setSessions([]);
          setActiveSessionId(null);
        }
      } finally {
        if (!cancelled) setIsLoadingSessions(false);
      }
    };

    loadSessions();
    return () => {
      cancelled = true;
    };
  }, [isOpen, projectId]);

  useEffect(() => {
    if (!isOpen || !activeSessionId) return;
    let cancelled = false;

    const loadHistory = async () => {
      setIsLoadingHistory(true);
      try {
        const data = await getAssistantHistory({ projectId, sessionId: activeSessionId });
        if (cancelled) return;

        const loaded = Array.isArray(data?.messages) ? data.messages : [];
        setMessages(loaded.map((m) => ({ role: m.role, content: m.content })));
      } catch (_) {
        if (!cancelled) setMessages([]);
      } finally {
        if (!cancelled) setIsLoadingHistory(false);
      }
    };

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [isOpen, projectId, activeSessionId]);

  if (!isOpen) return null;

  const handleCreateSession = async () => {
    try {
      const created = await createAssistantSession({ projectId, title: `Чат ${new Date().toLocaleString('ru-RU')}` });
      const newSession = created?.session;
      if (!newSession?.id) return;
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      setMessages([]);
    } catch (_) {
    }
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isSending) return;

    let sessionId = activeSessionId;
    if (!sessionId) {
      try {
        const created = await createAssistantSession({ projectId, title: 'Новый чат' });
        if (created?.session?.id) {
          sessionId = created.session.id;
          setSessions((prev) => [created.session, ...prev]);
          setActiveSessionId(sessionId);
        }
      } catch (_) {
        return;
      }
    }

    const userMessage = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsSending(true);

    try {
      const data = await askAssistant({
        message: text,
        history: historyForApi,
        context,
        projectId,
        sessionId
      });
      const resolvedSessionId = data?.sessionId || sessionId;
      if (resolvedSessionId && resolvedSessionId !== activeSessionId) {
        setActiveSessionId(resolvedSessionId);
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: data.answer }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Не удалось получить ответ AI: ${error.message}`
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div style={baseStyles.panel}>
      <div style={baseStyles.header}>
        <strong style={{ fontSize: '14px', color: '#22314d' }}>AI помощник</strong>
        <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#667' }}>
          Закрыть
        </button>
      </div>

      <div style={baseStyles.sessionRow}>
        <select
          value={activeSessionId || ''}
          onChange={(e) => setActiveSessionId(Number(e.target.value))}
          style={{
            flex: 1,
            border: '1px solid #ccd5e2',
            borderRadius: '8px',
            padding: '6px 8px',
            fontSize: '12px'
          }}
          disabled={isLoadingSessions || sessions.length === 0}
        >
          {sessions.length === 0 && <option value="">Нет чатов</option>}
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.title || `Чат #${session.id}`}
            </option>
          ))}
        </select>

        <button
          onClick={handleCreateSession}
          style={{
            border: 'none',
            borderRadius: '8px',
            backgroundColor: '#e6d6ea',
            color: '#5a2c63',
            padding: '6px 10px',
            fontSize: '12px',
            cursor: 'pointer'
          }}
        >
          Новый чат
        </button>
      </div>

      <div style={baseStyles.messages}>
        {isLoadingHistory && <div style={{ color: '#667', fontSize: '12px' }}>Загрузка истории...</div>}
        {!isLoadingHistory && messages.length === 0 && (
          <div style={{ color: '#667', fontSize: '12px' }}>Этот чат пуст. Задайте первый вопрос.</div>
        )}
        {messages.map((message, index) => {
          const isUser = message.role === 'user';
          return (
            <div
              key={`${message.role}-${index}`}
              style={{
                alignSelf: isUser ? 'flex-end' : 'flex-start',
                backgroundColor: isUser ? '#e6f1ff' : '#ffffff',
                color: '#1f2e49',
                border: '1px solid #d7e3f8',
                borderRadius: '10px',
                padding: '8px 10px',
                maxWidth: '88%',
                whiteSpace: 'pre-wrap',
                fontSize: '13px',
                lineHeight: '1.4'
              }}
            >
              {message.content}
            </div>
          );
        })}
        {isSending && <div style={{ color: '#667', fontSize: '12px' }}>AI думает...</div>}
      </div>

      <div style={baseStyles.inputWrap}>
        <textarea
          ref={textareaRef}
          value={input}
          placeholder="Напишите вопрос..."
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          disabled={isSending}
          style={{
            flex: 1,
            border: '1px solid #ccd5e2',
            borderRadius: '8px',
            padding: '6px 10px',
            fontSize: '13px',
            resize: 'none',
            lineHeight: '18px',
            minHeight: '32px',
            maxHeight: '84px'
          }}
        />
        <button
          onClick={handleSend}
          disabled={isSending}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: '0 0 auto',
            border: 'none',
            borderRadius: '8px',
            backgroundColor: '#e6d6ea',
            color: '#5a2c63',
            padding: '5px 10px',
            fontSize: '12px',
            width: '88px',
            height: '30px',
            marginBottom: '2px',
            cursor: isSending ? 'not-allowed' : 'pointer'
          }}
        >
          Отправить
        </button>
      </div>
    </div>
  );
}
