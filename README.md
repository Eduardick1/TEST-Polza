# Каталог компаний

Микро-приложение для импорта, аудита и серверного отображения каталога компаний.
Архитектурный контракт проекта зафиксирован в
[`docs/architecture.md`](docs/architecture.md).

## Требования

- Node.js `>= 20.9`
- pnpm `>= 10`
- Docker с Docker Compose

Локальная установка `psql` не требуется: схема применяется клиентом `psql`
внутри контейнера PostgreSQL.

## Первый запуск

1. Установить зависимости:

   ```bash
   pnpm install
   ```

2. Создать локальный `.env` из примера:

   ```bash
   cp .env.example .env
   ```

   В PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Запустить PostgreSQL и дождаться состояния `healthy`:

   ```bash
   pnpm db:up
   ```

4. Применить `db/schema.sql`:

   ```bash
   pnpm db:schema
   ```

5. Запустить Next.js:

   ```bash
   pnpm dev
   ```

Приложение будет доступно по адресу `http://localhost:3000`.

## Переменные окружения

Единственный шаблон конфигурации — `.env.example`. Локальный `.env` и другие
варианты `.env.*` игнорируются Git. Секреты нельзя добавлять в исходный код,
Docker Compose или коммиты.

## Команды

| Команда            | Назначение                                           |
| ------------------ | ---------------------------------------------------- |
| `pnpm dev`         | Запуск Next.js в режиме разработки                   |
| `pnpm lint`        | Статический анализ ESLint                            |
| `pnpm typecheck`   | Проверка TypeScript без генерации файлов             |
| `pnpm test`        | Запуск Vitest                                        |
| `pnpm db:up`       | Запуск PostgreSQL через Docker Compose               |
| `pnpm db:schema`   | Выполнение `psql -f db/schema.sql` внутри контейнера |
| `pnpm load:json`   | TODO: импорт JSON-страниц                            |
| `pnpm load:review` | TODO: карантинный импорт `review.csv`                |

## TODO: схема базы данных

Определить DDL таблицы `companies` на этапе реализации инфраструктурного
репозитория, не меняя утверждённые доменные поля и натуральный ключ `id`.

## TODO: импорт JSON

Реализовать `JsonPagesSource`, валидатор, нормализатор,
`CompanyIngestionPipeline`, PostgreSQL-репозиторий и CLI в соответствии с SSOT.

## TODO: аудит CSV

Реализовать `CsvSource`, карантин отклонённых записей, итоговый `ImportReport` и
генерацию `ANOMALIES.md`.

## TODO: страница `/companies`

Подключить Server Component к `SearchCompaniesUseCase` через типизированный
контракт без переноса бизнес-логики в браузер.

## TODO: тесты

Добавить модульные тесты доменных инвариантов и use cases, контрактные тесты
портов и интеграционные тесты PostgreSQL.
