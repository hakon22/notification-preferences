# Notification Preferences Service

REST-сервис управления пользовательскими предпочтениями уведомлений.

Стек: TypeScript, Node.js, Express, PostgreSQL, TypeORM, Docker, Jest.

## Основные возможности
- хранение дефолтных предпочтений по `(notificationType, channel)`;
- пользовательские override-настройки;
- quiet hours в IANA timezone с настраиваемой применимостью по типам;
- глобальные политики по `(notificationType, channel, region)`;
- evaluate API с результатом `allow`/`deny` и причиной;
- идемпотентные операции изменения предпочтений (state-idempotency);
- структурированное логирование через winston/`LoggerService` (console в dev, файлы в prod).

## Структура
- `server.ts` — точка входа, HTTP lifecycle;
- `app.ts` — `ApplicationService`, bootstrap Express;
- `routes` — маршруты API;
- `controllers` — HTTP-контроллеры;
- `services` — доменная и инфраструктурная логика;
- `services/app/` — `RouterService`, `LoggerService`, `BaseService`, `DatabaseService`;
- `types` — доменные enum и контракты;
- `db` — entities, datasource, migrations;
- `tests` — интеграционные и unit-тесты.

## Стиль кода
- имена файлов: `kebab-case`;
- для составных суффиксов используем формат `*.enum.ts`, `*.interface.ts`, `*.service.ts`, `*.entity.ts`, `*.schema.ts`;
- не используем дополнительные точки в base-name (плохо: `policy.decision.enum.ts`, хорошо: `policy-decision.enum.ts`).

## Запуск локально
1. Скопируйте `.env.example` в `.env` и при необходимости поменяйте переменные:
   - `APP_PORT` — порт HTTP-сервера (default `3010`);
   - `APP_NAME` — префикс имён log-файлов в production (default `app`);
   - `NODE_ENV` — `development` / `production` / `test`; влияет на транспорт логов и расширение файлов миграций (в Jest принудительно `test` + `DB_TYPE=sqljs`, см. `tests/setup.env.ts`);
   - `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, `DB_SCHEMA`;
   - `DB_LOGGING` — SQL-логирование TypeORM (`true` / `false`);
   - `DB_TYPE` — `postgres` (default) или `sqljs` (используется в тестах);
   - `IS_DOCKER` — выставляется автоматически в dev-контейнере (`TRUE`); при `DB_HOST=localhost` хост подменяется на `host.docker.internal` (см. `db/helpers/resolve-database-url.helper.ts`).
2. Установите зависимости:
   ```bash
   npm install
   ```
3. Примените миграции:
   ```bash
   npm run migration:run
   ```
4. Запустите сервис:
   ```bash
   npm run dev
   ```

Сервис поднимается на `http://localhost:3010` (или на порту из `APP_PORT`).

### npm-скрипты
| Команда | Назначение |
|---|---|
| `npm run dev` | запуск в development (`tsx server.ts`) |
| `npm run build` | сборка TypeScript в `dist/` |
| `npm run start` | запуск production-сборки (`node dist/server.js`) |
| `npm run start:server:prod` | запуск сервера в prod Docker-образе (`node ./server.js`) |
| `npm run start:server:docker:dev` | запуск сервера в dev Docker-образе (`NODE_ENV=development IS_DOCKER=TRUE`) |
| `npm run migration:run` | применение миграций (development) |
| `npm run migration:run:prod` | применение миграций (production, вне Docker — путь `dist/`) |
| `npm run migration:run:prod:docker` | применение миграций в prod Docker-образе (плоский путь `./db/`) |
| `npm run migration:create:name MigrationName` | создание новой миграции |
| `npm run test` | тесты (Jest) |
| `npm run test:watch` | тесты в watch-режиме |
| `npm run lint` | ESLint |

## Логирование

`LoggerService` (`services/app/logger.service.ts`) построен на **winston**. Вызовы в коде: `loggerService.info(TAG, message, ...args)` — первый аргумент (`TAG`, имя класса) попадает в поле `module`, остальные аргументы сериализуются в строку сообщения.

- **Development** (`NODE_ENV=development`): логи выводятся в stdout (цветной console transport).
- **Production и test** (любой `NODE_ENV`, кроме `development`): логи пишутся в `/srv/logs` с daily rotation:
  - `{APP_NAME}-%DATE%.log` — все уровни debug и выше;
  - `{APP_NAME}-error-%DATE%.log` — только error;
  - ротация: 20 MB, хранение 14 дней, gzip.
- Формат строки: `{pid} {timestamp} {level}: [{module}] {message}` (metadata и объекты — в хвосте сообщения как JSON).
- Timestamp в timezone `Europe/Moscow`.

Ключевые lifecycle-события логируются на всех слоях: init/destroy БД, bootstrap Express, evaluate-решения, изменения preferences, ошибки HTTP-запросов.

При фатальной ошибке старта сервер устанавливает `process.exitCode = 1` (см. `server.ts`).

## Docker (dev/prod)

Оба сценария требуют файла `.env` (см. `.env.example`). Для Docker задайте `APP_PORT=3016`.

Образы собираются multi-stage (`deps` → `builder` → `app`) на базе Node 25 Alpine: `npm ci`, `npm run build`, `tsc-alias`. Точка входа — `ENTRYPOINT ["npm", "run"]`, команда задаётся в compose.

| | Dev (`Dockerfile.dev`) | Prod (`Dockerfile.prod`) |
|---|---|---|
| `NODE_ENV` при сборке | не фиксируется | `production` |
| `.env` в образе | копируется на этапе build | не копируется (секреты через `env_file` на хосте) |
| Структура артефактов | `dist/` → корень `/app/` | `dist/` → корень `/app/` |

### Dev

**Предусловие:** Postgres запущен на хосте (в compose Postgres нет). В `.env` оставьте `DB_HOST=localhost` — в контейнере хост подменится на `host.docker.internal` через `extra_hosts` и `IS_DOCKER=TRUE`.

```bash
docker compose -f docker-compose.dev.yml up --build
```

- Сервис `app`: команда `start:server:docker:dev` — скомпилированный бандл с `NODE_ENV=development` (без hot-reload/`tsx`).
- Порт: `http://localhost:3016` (`3016:3016`).
- Миграции **не применяются автоматически** — выполните с хоста до или после старта:
  ```bash
  npm run migration:run
  ```
- Volume логов `C:/srv/logs:/srv/logs` опционален (в dev логи идут в console). На Linux/Mac замените путь, например `/srv/logs:/srv/logs`.

### Prod (локальная проверка)

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

- **`migrations`** (one-shot): `migration:run:prod:docker`, `restart: "no"`.
- **`server`**: `start:server:prod`, `restart: unless-stopped`.
- `depends_on.migrations.condition: service_completed_successfully` — сервер стартует только после успешного завершения миграций.
- `network_mode: host` — процесс слушает порт напрямую на хосте;
- Volume `/srv/logs:/srv/logs` **обязателен** для file-логов в production.
- Также монтируются `/etc/localtime` и `/etc/timezone` (read-only).

Сервис `server` использует образ из Docker Hub (`image` без локального `build`). На VPS перед `compose up` обязателен `docker pull`; без образа деплой не стартует.

### Prod (VPS / CI/CD)

Деплой автоматизирован workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

1. **Триггер:** push в ветку `production` или ручной `workflow_dispatch`.
2. **Build:** сборка `Dockerfile.prod`, push в `${DOCKER_USERNAME}/notification-preferences:latest`.
3. **Deploy:** SCP `docker-compose.prod.yml` на VPS → `docker pull` → `compose down` → `compose up -d` → `docker image prune -f`.

**На сервере должны быть созданы заранее** (CI их не копирует):

- каталог `/var/www/portfolio.am-projects.ru/notification-preferences/`
- файл `.env` с production-переменными
- каталог `/srv/logs`

**GitHub Secrets:** `DOCKER_USERNAME`, `DOCKER_TOKEN`, `SERVER_HOST`, `SERVER_USER`, `AM_PROJECTS_SSH_PRIVATE_KEY`.

Ручной деплой/перезапуск на сервере:

```bash
cd /var/www/portfolio.am-projects.ru/notification-preferences/
export DOCKER_USERNAME=your_dockerhub_user
docker login -u "$DOCKER_USERNAME"
docker pull "$DOCKER_USERNAME/notification-preferences:latest"
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml up -d
```

## Миграции
- Создание новой миграции:
  ```bash
  npm run migration:create:name MigrationName
  ```
- Применение (development):
  ```bash
  npm run migration:run
  ```
- Применение (production, вне Docker):
  ```bash
  npm run migration:run:prod
  ```
- Применение (production, в Docker — выполняется автоматически сервисом `migrations`):
  ```bash
  npm run migration:run:prod:docker
  ```

Базовая миграция `db/migrations/1779567539374-NotificationPreferencesBase.ts` создаёт:
- все таблицы;
- enum-типы Postgres;
- FK и индексы на все reference/FK-поля.

Миграция `db/migrations/1779571321322-SeedDefaultPreferences.ts` создаёт стартовые данные:
- 12 дефолтных предпочтений (все комбинации 3 notification types × 4 channels);
- глобальную политику (`MARKETING + SMS + EU = DENY`).

## API

При ошибках валидации или обработки контроллеры возвращают **400** с телом (включая отсутствующего пользователя — `"User not found"`, не **404**):
```json
{
  "message": "описание ошибки"
}
```

Необработанные исключения вне `try/catch` контроллеров могут дать **500** от Express (глобального error middleware нет).

### Справочник enum-значений
- `notificationType`: `MARKETING`, `TRANSACTIONAL`, `CONTENT`
- `channel`: `EMAIL`, `SMS`, `TELEGRAM`, `MAX`
- `region`: `EU`, `US`, `UK`, `APAC`, `RU`, `GLOBAL`

### POST `/users`
Создаёт пользователя с авто-сгенерированным `id`. Возвращает **201**.

`timezone` — опционально, default `UTC`.

Пример запроса:
```json
{
  "timezone": "Europe/Berlin"
}
```

Ответ:
```json
{
  "id": 1,
  "timezone": "Europe/Berlin"
}
```

### GET `/users/:id/preferences`
Возвращает итоговые preferences (дефолты + пользовательские override) и quiet hours. Статус **200**.

Query-параметр `groupBy` (опционально, default `NOTIFICATION_TYPE`):
- `NOTIFICATION_TYPE` — группировка по типу уведомления, внутри — каналы;
- `CHANNEL` — группировка по каналу, внутри — типы уведомлений.

Пример ответа (`GET /users/1/preferences`):
```json
{
  "groupBy": "NOTIFICATION_TYPE",
  "preferences": {
    "MARKETING": {
      "EMAIL": { "enabled": false },
      "SMS": { "enabled": false },
      "TELEGRAM": { "enabled": false },
      "MAX": { "enabled": false }
    },
    "TRANSACTIONAL": {
      "EMAIL": { "enabled": true },
      "SMS": { "enabled": true },
      "TELEGRAM": { "enabled": true },
      "MAX": { "enabled": true }
    },
    "CONTENT": {
      "EMAIL": { "enabled": true },
      "SMS": { "enabled": false },
      "TELEGRAM": { "enabled": true },
      "MAX": { "enabled": true }
    }
  },
  "quietHours": null
}
```

Пример ответа (`GET /users/1/preferences?groupBy=CHANNEL`):
```json
{
  "groupBy": "CHANNEL",
  "preferences": {
    "EMAIL": {
      "MARKETING": { "enabled": false },
      "TRANSACTIONAL": { "enabled": true },
      "CONTENT": { "enabled": true }
    },
    "SMS": {
      "MARKETING": { "enabled": false },
      "TRANSACTIONAL": { "enabled": true },
      "CONTENT": { "enabled": false }
    },
    "TELEGRAM": {
      "MARKETING": { "enabled": false },
      "TRANSACTIONAL": { "enabled": true },
      "CONTENT": { "enabled": true }
    },
    "MAX": {
      "MARKETING": { "enabled": false },
      "TRANSACTIONAL": { "enabled": true },
      "CONTENT": { "enabled": true }
    }
  },
  "quietHours": null
}
```

Ответ всегда содержит полную матрицу 3×4 (все `notificationType` и `channel`), независимо от `groupBy`.

### POST `/users/:id/preferences`
Обновляет предпочтения и/или quiet hours. Возвращает актуальное состояние. Статус **200**.

Query-параметр `groupBy` — тот же, что у GET (default `NOTIFICATION_TYPE`). Форма `preferences` в теле запроса должна соответствовать выбранному `groupBy`.

Patch-семантика: в `preferences` передаются только изменяемые ячейки; остальные настройки не меняются.

Пример запроса (`groupBy=NOTIFICATION_TYPE`):
```json
{
  "preferences": {
    "MARKETING": {
      "EMAIL": { "enabled": false }
    }
  },
  "quietHours": {
    "timezone": "Europe/Berlin",
    "startTime": "22:00",
    "endTime": "08:00",
    "appliesToTypes": ["MARKETING", "CONTENT"]
  }
}
```

Пример patch при `groupBy=CHANNEL`:
```json
{
  "preferences": {
    "SMS": {
      "MARKETING": { "enabled": false }
    }
  }
}
```

Поле `quietHours` можно не передавать — тогда quiet hours не изменяются. Передайте `"quietHours": null`, чтобы удалить настройку (в ответе будет `"quietHours": null`). Ответ — тот же сгруппированный формат, что у GET (полная матрица `preferences` с учётом `groupBy`).

При передаче `quietHours` массив `appliesToTypes` **заменяет** список применимых типов целиком (типы, не указанные в массиве, сбрасываются в «не применять»), а не дополняет предыдущую настройку.

### POST `/evaluate`
Принимает решение `allow`/`deny` для отправки уведомления. Статус **200**.

Пример запроса:
```json
{
  "userId": 1,
  "notificationType": "MARKETING",
  "channel": "SMS",
  "region": "EU",
  "datetime": "2026-05-21T21:30:00Z"
}
```

Пример ответа (deny):
```json
{
  "decision": "deny",
  "reason": "blocked_by_global_policy"
}
```

Пример ответа (allow):
```json
{
  "decision": "allow",
  "reason": "allowed"
}
```

Глобальная политика в evaluate блокирует отправку только при `decision = DENY` в БД; записи с `ALLOW` на решение не влияют.

Возможные значения `reason`:
- `allowed`
- `blocked_by_global_policy`
- `blocked_by_user_preference` (в т.ч. когда канал выключен дефолтом, без user override)
- `blocked_by_quiet_hours`

## Тесты
```bash
npm run test
```

Интеграционные и unit-тесты (`tests/setup.env.ts` задаёт `DB_TYPE=sqljs`, без прогона миграций):

| Файл | Сценарии |
|---|---|
| `tests/preferences.api.spec.ts` | дефолты нового пользователя; patch preferences (`groupBy` NOTIFICATION_TYPE и CHANNEL); quiet hours (set, удаление через `null`, omit при обновлении preferences); идемпотентность повторного patch preferences |
| `tests/evaluate.api.spec.ts` | deny по global policy; deny по quiet hours |
| `tests/quiet-hours.unit.spec.ts` | окно quiet hours через полночь (`isInQuietHours`) |

Пока **не** покрыто тестами: evaluate `allowed`, evaluate `blocked_by_user_preference`, идемпотентность quiet hours (в коде реализована).

Watch-режим:
```bash
npm run test:watch
```

## Линтинг
```bash
npm run lint
```

## Ключевые архитектурные решения
- приоритет evaluate-правил: `global policy (только DENY) -> user/default preference -> quiet hours`;
- доменные enum для `notificationType`, `channel`, `region`;
- `user_account.id` создаётся только авто-генерацией (SERIAL), для регистрации есть отдельный метод `POST /users`;
- timezone (`user_account`, `quiet_hours`) хранится как Postgres ENUM (`timezone_enum`), значения берутся из полного IANA списка в `types/preferences/enums/timezone.enum.ts`;
- разделение API-слоя и доменной логики (routes/controllers/services);
- транзакционное обновление `POST /users/:id/preferences`;
- TAG-based logging: каждый класс использует `TAG` (имя класса) и человекочитаемые сообщения;
- lifecycle-логирование bootstrap (Server → ApplicationService → DatabaseService) и доменных операций (evaluate, preferences);
- graceful startup failure: при ошибке инициализации `process.exitCode = 1`.

## Что добавить до production
- аутентификация/авторизация;
- rate-limit и anti-abuse (например, не больше N вызовов в минуту с одного IP/ключа), чтобы сервис не положили спамом или перебором id пользователей;
- OpenAPI/Swagger и контрактные тесты (какие эндпоинты, поля, коды ответов) и автоматические проверки, что реальный код не расходится с этим описанием;
- метрики (например Prometheus/Grafana);
- аудит изменений предпочтений (отдельный журнал «кто, когда и что поменял». Нужен для разборов инцидентов и обработки запросов вроде «почему у пользователя отключили SMS»).
