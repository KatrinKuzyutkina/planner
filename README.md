# Планировщик задач

[![Coverage Status](https://coveralls.io/repos/KatrinKuzyutkina/planner/badge.svg?branch=main)](https://coveralls.io/github/KatrinKuzyutkina/planner?branch=main)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=KatrinKuzyutkina_planner&metric=alert_status)](https://sonarcloud.io/dashboard?id=KatrinKuzyutkina_planner)
[![Code smells](https://sonarcloud.io/api/project_badges/measure?project=KatrinKuzyutkina_planner&metric=code_smells)](https://sonarcloud.io/dashboard?id=KatrinKuzyutkina_planner)

Веб-приложение для личного планирования: задачи, заметки, проекты, финансы и сводка за выбранный период. Клиент — React, сервер — Express, данные хранятся в MySQL. 

## Что умеет приложение

- Регистрация и вход. Пароль при регистрации не короче 8 символов. Роль пользователя берётся из базы, а не из подписи токена.
- Свои задачи: создание, изменение, удаление и отбор по категории и статусу.
- Заметки и проекты. В карточке проекта видны связанные задачи, заметки и финансовые операции.
- Финансы. Выполнение задачи с типом, суммой больше нуля и категорией создаёт одну финансовую операцию. Повторное сохранение обновляет её, снятие выполнения или удаление задачи убирает операцию.
- Сводка на главной за выбранный период.
- Роли `user` и `admin`, подписки `pro` и `team`.
- Помощник: сообщение уходит на внешний API, история диалога сохраняется.

## Стек

| Часть | Технологии |
| --- | --- |
| Клиент | React 18, Material UI |
| Сервер | Node.js, Express 5, JWT, bcrypt |
| База | MySQL |
| Тесты | Jest, Supertest, Istanbul |

## Запуск

Нужны Node.js 18 или новее и MySQL. В корне репозитория и в каталоге `server` отдельно устанавливаются зависимости.

```bash
npm install
cd server
npm install
```

Параметры сервера читаются из `server/.env`. Пароль базы и секрет JWT задаются только там и в репозиторий не кладутся.

```env
PORT=3001
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=task_planner
JWT_SECRET=
NEURO_API_KEY=
NEURO_API_BASE_URL=
```

Два процесса:

```bash
cd server
npm start
```

```bash
npm start
```

Клиент открывается на `http://localhost:3000` и ходит на API `http://localhost:3001`. Адрес API можно переопределить переменной `REACT_APP_API_URL`.

## Тесты

Автоматические тесты не подключаются к MySQL: маршруты поднимаются на памяти. Приёмочные сценарии выполняются вручную в браузере и в покрытие Istanbul не входят.

Сервер, из каталога `server`:

```bash
npm test
```

Клиент, из корня репозитория:

```bash
npm run test:coverage
```
