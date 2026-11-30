# Структура проекта TaskFlow

## Backend (`server/src/`)

### 1. База данных и SQL 
| Папка/файл | Назначение |
|---|---|
| `database/mysql-connection.js` | Подключение к MySQL (`mysql2`), функция `dbQuery` |
| `database/run-migrations.js` | Миграции схемы (роли, подписки) |
| `database/mappers/task-row-mapper.js` | SQL-строка задачи ↔ JSON для API |
| `database/mappers/user-row-mapper.js` | SQL-строка пользователя ↔ профиль API |
| `database/mappers/ai-chat-row-mapper.js` | SQL AI-чата ↔ JSON |
| `init_full.sql`, `sql_*.sql` (корень) | Схема таблиц в MySQL |

### 2. Сохранение данных
| Папка/файл | Назначение |
|---|---|
| `services/aiChatService.js` | INSERT/CREATE для AI-чата |
| `services/financeService.js` | Создание/обновление финансовых операций |
| `services/subscriptionService.js` | Логика подписок |
| `routing/routers/*.router.js` | SQL `SELECT/INSERT/UPDATE/DELETE` в обработчиках |

### 3. Авторизация
| Папка/файл | Назначение |
|---|---|
| `auth/jwt-token.js` | Генерация JWT, роли |
| `auth/authenticate-token.middleware.js` | Проверка Bearer-токена |
| `auth/authorize-roles.middleware.js` | Проверка роли (admin/user) |
| `auth/index.js` | Сводный экспорт auth-модулей |

### 4. Маршрутизация и роутеры
| Папка/файл | Назначение |
|---|---|
| `app-start.js` | Точка входа: Express + CORS + JSON |
| `routing/register-all-routes.js` | Подключение всех роутеров |
| `routing/routers/auth.router.js` | `/auth/*`, `/admin/*`, `/subscriptions/*` |
| `routing/routers/task.router.js` | `/tasks` |
| `routing/routers/note.router.js` | `/notes`, `/note-categories` |
| `routing/routers/project.router.js` | `/projects` |
| `routing/routers/finance.router.js` | `/finance/*` |
| `routing/routers/category.router.js` | `/categories` |
| `routing/routers/settings.router.js` | `/settings` |
| `routing/routers/ai.router.js` | `/ai/assistant/*` |

### 5. WebSockets
| Папка/файл | Назначение |
|---|---|
| `websockets/admin-notifications.websocket.js` | `/ws`, уведомления для админов |

### 6. Готовые библиотеки (backend)
| Библиотека | Где используется |
|---|---|
| `express` | `app-start.js`, роутеры |
| `mysql2` | `database/mysql-connection.js` |
| `bcrypt` | `auth.router.js` (хэш паролей) |
| `jsonwebtoken` | `auth/`, websockets |
| `cors` | `app-start.js` |
| `swagger-ui-express` | `server/swagger.js` |

---

## Frontend (`src/`)

### 1. Запросы к API (сохранение через HTTP)
| Папка/файл | Назначение |
|---|---|
| `api/http-client.js` | Базовый `fetch`, токен в `localStorage` |
| `api/auth.api.js` | Вход, регистрация, профиль |
| `api/tasks.api.js` | Задачи |
| `api/notes.api.js` | Заметки |
| `api/finance.api.js` | Финансы |
| `api/projects.api.js` | Проекты |
| `api/assistant.api.js` | AI-помощник |
| `api/admin.api.js` | Админ и подписки |
| `api/index.js` | Сводный экспорт |
| `shared/api/client.js` | Совместимость со старыми импортами |

### 2. Авторизация (UI и права)
| Папка/файл | Назначение |
|---|---|
| `auth/components/AuthScreen.jsx` | Экран входа (гость) |
| `auth/components/SettingsModal.jsx` | Настройки + подписка |
| `auth/components/AdminPanel.jsx` | Только для `role === 'admin'` |
| `auth/hooks/useAdminFeatures.js` | Админ-данные и подписки |
| `app/App.jsx` | `if (!currentUser)` → AuthScreen, иначе приложение |

### 3. Навигация по разделам (UI-маршрутизация)
| Папка/файл | Назначение |
|---|---|
| `navigation/Sidebar.js` | Меню разделов |
| `navigation/AppContent.jsx` | Показ home/tasks/notes/finance/projects по `selectedCategory` |
| `app/App.jsx` | Состояние `selectedCategory`, `selectedNoteCategory` |

### 4. WebSockets (frontend)
| Папка/файл | Назначение |
|---|---|
| `websockets/useAdminWebSocket.js` | Подключение к `/ws` для админа |

### 5. Готовые библиотеки (frontend)
| Папка/файл | Библиотека |
|---|---|
| `libraries/react-color/ColorPickerPanel.jsx` | `react-color` |
| `features/productivity/` | `chart.js`, `react-chartjs-2` |
| `features/notes/` | `react-quill` |
| `package.json` | `react`, `@mui/material`, `react-calendar` |

### 6. Функциональные экраны
| Папка | Назначение |
|---|---|
| `features/tasks/` | Задачи, календарь |
| `features/notes/` | Заметки |
| `features/finance/` | Финансы |
| `features/projects/` | Проекты |
| `features/home/` | Дашборд |
| `features/assistant/` | AI-чат |
| `features/productivity/` | График продуктивности |

---

## Запуск

- **Frontend:** `npm start` (корень проекта)
- **Backend:** `npm start` в папке `server/` → `server/index.js` → `server/src/app-start.js`
