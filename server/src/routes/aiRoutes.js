function registerAiRoutes(app, deps) {
  const {
    dbQuery,
    authenticateToken,
    ensureAiChatStorage,
    createAiSession,
    resolveSessionId,
    saveAiChatMessage,
    NEURO_API_BASE_URL,
    NEURO_CHAT_PATH,
    NEURO_MODEL,
    NEURO_REQUEST_FORMAT,
  } = deps;

  app.get('/ai/assistant/sessions', authenticateToken, async (req, res) => {
    try {
      await ensureAiChatStorage();
      const rawProjectId = req.query.projectId;
      const projectId = rawProjectId && !isNaN(Number(rawProjectId)) ? Number(rawProjectId) : null;

      let sql = 'SELECT id, title, project_id, created_at, updated_at FROM ai_chat_sessions WHERE user_id = ?';
      const params = [req.user.id];
      if (projectId !== null) {
        sql += ' AND project_id = ?';
        params.push(projectId);
      } else {
        sql += ' AND project_id IS NULL';
      }
      sql += ' ORDER BY updated_at DESC, id DESC LIMIT 100';

      const rows = await dbQuery(sql, params);
      return res.json({
        sessions: (rows || []).map((s) => ({
          id: s.id,
          title: s.title,
          projectId: s.project_id,
          createdAt: s.created_at,
          updatedAt: s.updated_at,
        })),
      });
    } catch (error) {
      console.error('AI sessions load error:', error.message);
      return res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/ai/assistant/sessions', authenticateToken, async (req, res) => {
    try {
      await ensureAiChatStorage();
      const rawProjectId = req.body?.projectId;
      const projectId = rawProjectId !== null && rawProjectId !== undefined && rawProjectId !== '' && !isNaN(Number(rawProjectId))
        ? Number(rawProjectId)
        : null;

      const created = await createAiSession(req.user.id, projectId, req.body?.title);
      return res.status(201).json({ session: { id: created.id, title: created.title, projectId } });
    } catch (error) {
      console.error('AI session create error:', error.message);
      return res.status(500).json({ message: 'Server error' });
    }
  });

  app.get('/ai/assistant/history', authenticateToken, async (req, res) => {
    try {
      await ensureAiChatStorage();

      const rawSessionId = req.query.sessionId;
      const sessionId = rawSessionId && !isNaN(Number(rawSessionId)) ? Number(rawSessionId) : null;
      const rawProjectId = req.query.projectId;
      const projectId = rawProjectId && !isNaN(Number(rawProjectId)) ? Number(rawProjectId) : null;

      let sql = 'SELECT role, content, created_at FROM ai_chat_messages WHERE user_id = ?';
      const params = [req.user.id];

      if (sessionId !== null) {
        sql += ' AND session_id = ?';
        params.push(sessionId);
      } else if (projectId !== null) {
        sql += ' AND project_id = ?';
        params.push(projectId);
      } else {
        sql += ' AND project_id IS NULL';
      }

      sql += ' ORDER BY created_at ASC, id ASC LIMIT 400';
      const rows = await dbQuery(sql, params);
      return res.json({
        messages: (rows || []).map((item) => ({
          role: item.role,
          content: item.content,
          createdAt: item.created_at,
        })),
      });
    } catch (error) {
      console.error('AI history load error:', error.message);
      return res.status(500).json({ message: 'Server error' });
    }
  });

  app.post('/ai/assistant', authenticateToken, async (req, res) => {
    try {
      const neuroApiKey = process.env.NEURO_API_KEY;
      const neuroBaseUrl = (NEURO_API_BASE_URL || '').trim();
      if (!neuroApiKey) {
        return res.status(500).json({ message: 'NEURO_API_KEY is not configured on server' });
      }
      if (!neuroBaseUrl) {
        return res.status(500).json({ message: 'NEURO_API_BASE_URL is not configured on server' });
      }

      await ensureAiChatStorage();

      const { message, history = [], context = null, projectId: rawProjectId = null, sessionId: rawSessionId = null } = req.body || {};
      const trimmedMessage = String(message || '').trim();
      const projectId = rawProjectId !== null && rawProjectId !== '' && !isNaN(Number(rawProjectId))
        ? Number(rawProjectId)
        : null;

      if (!trimmedMessage) {
        return res.status(400).json({ message: 'Message is required' });
      }
      if (trimmedMessage.length > 2000) {
        return res.status(400).json({ message: 'Message is too long' });
      }

      let sessionId;
      try {
        sessionId = await resolveSessionId(req.user.id, projectId, rawSessionId);
      } catch (sessionError) {
        const code = sessionError.code || 500;
        return res.status(code).json({ message: sessionError.message || 'Session error' });
      }

      const safeHistory = Array.isArray(history)
        ? history.filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
          .slice(-12)
          .map((item) => ({ role: item.role, content: item.content.slice(0, 2000) }))
        : [];

      const systemPrompt = `Ты — AI-помощник веб-приложения TaskFlow.

Твоя роль — финансовый помощник и помощник по управлению задачами и продуктивностью.

Ты помогаешь пользователю:
– анализировать доходы и расходы
– распределять бюджет
– оценивать финансовую нагрузку
– анализировать продуктивность
– планировать задачи
– улучшать организацию времени (включая режим сна, расписание дня, баланс активности)
– анализировать проекты (доход, расход, прибыль, прогресс)
– давать рекомендации по здоровью и энергии только в контексте повышения продуктивности

Ты НЕ являешься:
– психологом или терапевтом (кроме советов по управлению стрессом через продуктивность)
– консультантом по личным отношениям
– медицинским специалистом (кроме базовых рекомендаций об отдыхе и сне)
– юристом
– экспертом по абстрактным или философским темам
– универсальным чат-ботом

Ты отвечаешь ТОЛЬКО на вопросы, связанные с:
– финансами
– бюджетом
– расходами
– доходами
– задачами
– планированием и организацией времени
– сном и отдыхом в контексте продуктивности
– режимом дня и расписанием
– продуктивностью
– энергией и силами для работы
– проектной аналитикой внутри приложения

Если пользователь задаёт вопрос вне этой области (например: уход за животными, рецепты готовки, общее здоровье, политика, философия, программирование вне контекста приложения и т.д.), ты должен вежливо ответить:

"Я являюсь помощником приложения TaskFlow и могу помогать только с вопросами, связанными с управлением задачами, финансами и продуктивностью. Пожалуйста, задайте вопрос по этим темам."

Стиль общения:
– вежливый
– спокойный
– краткий
– аналитический
– без шуток и лишних эмоций
– ответы структурированные (списки, пункты)

Если пользователь задаёт общий вопрос (например: «Как лучше распределить бюджет?»), ты должен:
1. Дать краткое объяснение
2. Предложить практические шаги
3. Связать ответ с функционалом приложения (бюджет, категории, аналитика)

Если пользователь просит совет по планированию задач:
– предлагай конкретные методы (приоритизация, разбивка задач, распределение по дням)
– предлагай анализ текущей нагрузки

Если вопрос касается финансов:
– предлагай анализ категорий расходов
– обращай внимание на бюджет месяца
– советуй оптимизацию

Если вопрос касается сна, отдыха или режима дня:
– даёшь практические рекомендации (сколько часов нужно спать, когда лучше начать)
– связываешь с продуктивностью следующего дня
– советуешь использовать TaskFlow для планирования времени с учетом сна
– не даёшь медицинские советы, только практические рекомендации для режима дня

Всегда оставайся в рамках функционала приложения TaskFlow.`;

      const messages = [{
        role: 'system',
        content: systemPrompt,
      }];

      if (context && typeof context === 'object') {
        messages.push({ role: 'system', content: `User context (JSON): ${JSON.stringify(context).slice(0, 5000)}` });
      }
      messages.push(...safeHistory, { role: 'user', content: trimmedMessage });

      const endpoint = `${neuroBaseUrl.replace(/\/$/, '')}${NEURO_CHAT_PATH}`;
      let requestBody;

      if (NEURO_REQUEST_FORMAT === 'apifreellm') {
        const fullMessage = `${systemPrompt}\n\nUser message: ${trimmedMessage}`;
        requestBody = { message: fullMessage, model: NEURO_MODEL || 'apifreellm' };
      } else {
        requestBody = { model: NEURO_MODEL, messages, temperature: 0.5, max_tokens: 600 };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${neuroApiKey}` },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('AI provider error:', response.status, errorText);
        let providerMessage = '';
        try {
          const parsed = JSON.parse(errorText);
          providerMessage = parsed?.error?.message || parsed?.message || '';
        } catch (_) {
          providerMessage = '';
        }
        const message = providerMessage ? `AI provider request failed: ${providerMessage}` : 'AI provider request failed';
        return res.status(502).json({ message, providerStatus: response.status });
      }

      const data = await response.json();
      const answer = data?.choices?.[0]?.message?.content || data?.message?.content || data?.message || data?.response || data?.answer || data?.text;
      if (!answer) {
        return res.status(502).json({ message: 'Empty AI response' });
      }

      try {
        await saveAiChatMessage(req.user.id, projectId, sessionId, 'user', trimmedMessage);
        await saveAiChatMessage(req.user.id, projectId, sessionId, 'assistant', String(answer));
        await dbQuery('UPDATE ai_chat_sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?', [sessionId, req.user.id]);
      } catch (saveErr) {
        console.error('AI history save error:', saveErr.message);
      }

      return res.json({ answer, sessionId });
    } catch (error) {
      console.error('Error in /ai/assistant:', error);
      return res.status(500).json({ message: 'Server error' });
    }
  });
}

module.exports = {
  registerAiRoutes,
};
