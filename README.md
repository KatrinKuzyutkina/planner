# Планировщик задач

<<<<<<< Updated upstream
=======
![CI/CD GitHub Actions](https://github.com/KatrinKuzyutkina/planner/actions/workflows/main.yml/badge.svg)
>>>>>>> Stashed changes
[![Coverage Status](https://coveralls.io/repos/KatrinKuzyutkina/planner/badge.svg?branch=main)](https://coveralls.io/github/KatrinKuzyutkina/planner?branch=main)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=KatrinKuzyutkina_planner&metric=alert_status)](https://sonarcloud.io/dashboard?id=KatrinKuzyutkina_planner)
[![Bugs](https://sonarcloud.io/api/project_badges/measure?project=KatrinKuzyutkina_planner&metric=bugs)](https://sonarcloud.io/summary/new_code?id=KatrinKuzyutkina_planner)
[![Code smells](https://sonarcloud.io/api/project_badges/measure?project=KatrinKuzyutkina_planner&metric=code_smells)](https://sonarcloud.io/dashboard?id=KatrinKuzyutkina_planner)

Веб-приложение для личного планирования: задачи, заметки, проекты, финансы и сводка за выбранный период. Клиент — React, сервер — Express, данные хранятся в MySQL. Вход по JWT, запросы ходят с заголовком `Authorization: Bearer`.

Кузюткина Екатерина Сергеевна, группа 22407.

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

Последний замер покрытия строк измеряемых модулей: **88,6%** (766 из 865). Сервер — 87,3% строк, клиент — 97,2%.

<<<<<<< Updated upstream
На GitHub тот же прогон запускает workflow `Run Unit Tests` при push и pull request в `main`. Пока workflow ни разу не выполнялся, первый бейдж показывает `no status`. После успешного прогона он становится зелёным.
=======
Верхняя строка не хранит цифры в этом файле. Её рисуют сервисы после прогона workflow на ветке `main`:

- первый бейдж — результат workflow `Run Unit Tests`;
- второй — процент строк, который workflow отправляет в Coveralls из `coverage/lcov.info` и `server/coverage/lcov.info`;
- три последних — порог качества, число ошибок и число code smells из SonarCloud, проект `KatrinKuzyutkina_planner`.

`coverage unknown` и `Quality gate not computed` значат, что разбор кода прошёл, а отчёт покрытия до сервиса не дошёл. Порог качества в SonarCloud считает покрытие обязательным условием: без lcov он не может выставить passed или failed. Числа bugs и code smells от этого не зависят.

В SonarCloud у проекта нужно выключить Automatic Analysis: иначе он затирает прогон из GitHub пустым покрытием. Репозиторий должен быть добавлен в Coveralls, в секретах GitHub — лежать `SONAR_TOKEN`. Бейджи читают ветку `main`, прогон только в pull request их не обновляет.
>>>>>>> Stashed changes
