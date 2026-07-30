# Каталог компаний

Микро-приложение загружает постраничную JSON-выгрузку в
PostgreSQL, показывает серверный каталог с поиском и фильтром, а подозрительный
CSV пропускает через карантинный аудит.

Главный архитектурный контракт проекта — [`docs/architecture.md`](docs/architecture.md).
При расхождении кода и документа сначала меняется и утверждается архитектура.

## Стек

- Node.js 20.9+, pnpm 10, TypeScript со `strict: true`;
- Next.js 15 App Router и React 19;
- Tailwind CSS 4;
- PostgreSQL 16, `pg`, `pg_trgm`;
- Zod, `csv-parse`, `tsx`;
- Vitest, ESLint, Prettier;
- Docker Compose.

## Возможности

- детерминированное чтение `page_001.json` … `page_020.json`;
- структурная Zod-валидация и доменные инварианты;
- NFKC-нормализация, `trim`, схлопывание пробелов и канонизация города;
- дедупликация по натуральному ключу `id`, где побеждает последняя валидная запись;
- транзакционный batch-upsert по 500 компаний;
- идемпотентный повторный импорт с результатом `UNCHANGED`;
- серверная страница `/companies` с URL-состоянием, поиском, городом и пагинацией;
- CSV-аудит с rejected-записями, машиночитаемыми кодами и `ANOMALIES.md`;
- аналитические SQL-запросы в [`db/queries.sql`](db/queries.sql).

## Запуск с нуля

### 1. Подготовить входные файлы

Каталог `data_pack/` не попадает в Git. Поместите в него:

```text
data_pack/
├── page_001.json
├── ...
├── page_020.json
└── review.csv
```

### 2. Установить зависимости

```bash
pnpm install
```

### 3. Создать локальное окружение

```bash
cp .env.example .env
```

PowerShell:

```powershell
Copy-Item .env.example .env
```

`.env` игнорируется Git. Значения подключения читаются только из
`process.env`; единственная точка создания `pg.Pool` —
`src/infrastructure/db/pool.ts`.

### 4. Запустить PostgreSQL

```bash
pnpm db:up
```

### 5. Применить схему

```bash
pnpm db:schema
```

Скрипт создаёт таблицу, ограничения, btree-индексы и GIN `pg_trgm`. Повторный
запуск безопасен и не удаляет данные.

### 6. Загрузить JSON

```bash
pnpm load:json -- data_pack/
```

Для ненулевого exit code при наличии rejected-записей:

```bash
pnpm load:json -- data_pack/ --strict
```

На предоставленной выгрузке первый запуск дал:

| read | unique | inserted | updated | unchanged | rejected |
| ---: | -----: | -------: | ------: | --------: | -------: |
| 1000 |    994 |      994 |       0 |         0 |        0 |

Повторный запуск подтвердил идемпотентность:

| read | unique | inserted | updated | unchanged | rejected |
| ---: | -----: | -------: | ------: | --------: | -------: |
| 1000 |    994 |        0 |       0 |       994 |        0 |

### 7. Выполнить CSV-аудит

```bash
pnpm load:review -- data_pack/review.csv
```

Валидные уникальные строки импортируются тем же пайплайном. Отклонённые строки и
машиночитаемые причины сохраняются в `reports/review-audit/`, а сводка —
в [`ANOMALIES.md`](ANOMALIES.md).

### 8. Запустить приложение

```bash
pnpm dev
```

Откройте [http://localhost:3000/companies](http://localhost:3000/companies).

Обычная GET-форма работает при выключенном JavaScript. Клиентский debounce
является только улучшением и изменяет URL через `router.replace`.

## Задача 3: карантинный аудит CSV

`CsvSource` декодирует CSV в недоверенные `RawRecord`. Далее каждая строка
проходит тот же набор структурных и доменных проверок, что JSON. Ошибки уровня
`ERROR` отправляют строку в rejected; `WARNING` сохраняется в статистике, но не
блокирует импорт.

Реальный прогон `review.csv`:

| read | valid | unique | duplicates | rejected rows |
| ---: | ----: | -----: | ---------: | ------------: |
|  207 |   194 |    191 |          3 |            13 |

Полный отчёт: [`ANOMALIES.md`](ANOMALIES.md).

## Аналитика

Запросы выполнялись после JSON-импорта и CSV-аудита:

```bash
docker compose exec -T postgres \
  psql -U app -d companies -f /workspace/db/queries.sql
```

Итоговое хранилище содержит `1179` строк и `1179` уникальных `id`.

### 1. Топ-5 категорий по числу компаний

| Категория             | Компаний |
| --------------------- | -------: |
| IT-интегратор         |      111 |
| Оптовая торговля      |       91 |
| Рекламное агентство   |       90 |
| Строительная компания |       87 |
| Юридические услуги    |       71 |

### 2. Средний рейтинг по городам среди компаний с 10+ отзывами

| Город                         | Средний рейтинг | Компаний |
| ----------------------------- | --------------: | -------: |
| Санкат-Петербург              |            4.70 |        1 |
| Moscow                        |            4.50 |        1 |
| Пермь                         |            4.43 |       33 |
| Омск                          |            4.42 |       24 |
| Сочи                          |            4.36 |       16 |
| Тюмень                        |            4.36 |       27 |
| Уфа                           |            4.32 |       39 |
| Нижний Новгород               |            4.31 |       57 |
| Воронеж                       |            4.31 |       33 |
| Ростов-на-Дону                |            4.31 |       43 |
| Екатеринбург                  |            4.30 |       59 |
| Новосибирск                   |            4.30 |       76 |
| Самара                        |            4.29 |       39 |
| Казань                        |            4.29 |       50 |
| Краснодар                     |            4.28 |       60 |
| Санкт-Петербург               |            4.27 |      121 |
| Москва                        |            4.24 |      209 |
| Волгоград                     |            4.22 |       36 |
| РЎР°РЅРєС‚-РџРμС‚РμСЂР±СѓСЂРі |            4.20 |        1 |
| Челябинск                     |            4.17 |       35 |
| Калуга                        |            4.14 |        5 |
| Тула                          |            4.10 |        7 |
| Ярославль                     |            4.08 |        6 |
| РњРѕСЃРєРІР°                  |            3.80 |        1 |

Необычные написания городов пришли из подозрительной CSV-выгрузки и отражены
предупреждениями `CITY_UNMAPPED`.

### 3. Доля компаний с сайтом по категориям

| Категория             | Доля с сайтом, % |
| --------------------- | ---------------: |
| Ресторан              |             85.1 |
| Клининг               |             85.0 |
| Производство мебели   |             82.7 |
| Юридические услуги    |             81.7 |
| IT-интегратор         |             80.2 |
| Фитнес-клуб           |             80.0 |
| Пекарня               |             79.3 |
| Бухгалтерские услуги  |             79.0 |
| Логистика             |             77.8 |
| Риэлторское агентство |             77.8 |
| Автосервис            |             76.5 |
| Охранное предприятие  |             75.7 |
| Образовательный центр |             75.5 |
| Рекламное агентство   |             74.4 |
| Ветеринарная клиника  |             73.9 |
| Кофейня               |             72.2 |
| Медицинский центр     |             70.3 |
| Салон красоты         |             70.0 |
| Оптовая торговля      |             69.2 |
| Стоматология          |             67.8 |
| Строительная компания |             66.7 |
| Типография            |             62.5 |

## Архитектура

Зависимости направлены только внутрь:

```text
Infrastructure/UI → Interface Adapters → Application → Domain
```

### Диаграмма классов

```mermaid
classDiagram
direction LR

namespace Domain {
    class Company {
        <<entity>>
        +String id
        +String name
        +String category
        +String city
        +String address
        +Rating? rating
        +ReviewsCount reviewsCount
        +URL? site
        +String? phone
        +create(data) Company
        +replaceDetails(data) Company
    }

    class Rating {
        <<value object>>
        -Number value
        +create(value) Rating
        +value() Number
    }

    class ReviewsCount {
        <<value object>>
        -Integer value
        +create(value) ReviewsCount
        +value() Integer
    }

    class NormalizationRules {
        <<domain service>>
        +normalizeText(value) String
        +requiredText(value, field) String
        +emptyToNull(value) String?
        +canonicalCity(value) NormalizedCity
    }

    class NormalizedCity {
        <<value object>>
        +String value
        +Boolean aliasMatched
    }

    class ValidationIssue {
        <<value object>>
        +IssueSeverity severity
        +String code
        +String field
        +Unknown rawValue
    }

    class IssueSeverity {
        <<enumeration>>
        ERROR
        WARNING
    }
}

namespace Application {
    class RawRecord {
        <<boundary model>>
        +String sourceId
        +String sourceRef
        +Integer sourceOrder
        +Unknown payload
    }

    class ValidatedCompanyRecord {
        <<input model>>
        +String id
        +String name
        +String category
        +String city
        +String address
        +Number? rating
        +Integer reviewsCount
        +String? site
        +String? phone
    }

    class ValidationResult {
        +ValidatedCompanyRecord? record
        +List~ValidationIssue~ issues
    }

    class NormalizationResult {
        +Company? company
        +List~ValidationIssue~ issues
    }

    class RejectedRecord {
        +RawRecord rawRecord
        +List~ValidationIssue~ issues
    }

    class ImportReport {
        <<response DTO>>
        +String sourceId
        +ImportStatus status
        +Instant startedAt
        +Instant? finishedAt
        +Integer read
        +Integer valid
        +Integer rejectedRows
        +Integer duplicates
        +Integer unique
        +Integer inserted
        +Integer updated
        +Integer unchanged
        +List~ValidationIssue~ rejected
        +Map~String,Integer~ issuesByCode
    }

    class ImportStatus {
        <<enumeration>>
        RUNNING
        SUCCEEDED
        FAILED
    }

    class UpsertResult {
        +String companyId
        +UpsertStatus status
    }

    class UpsertStatus {
        <<enumeration>>
        INSERTED
        UPDATED
        UNCHANGED
    }

    class CompanySearchSpec {
        +String? search
        +String? canonicalCity
        +Integer limit
        +Integer offset
    }

    class CompanySearchResult {
        +List~Company~ items
        +Integer total
        +List~String~ cities
    }

    class SearchCompaniesRequest {
        <<request DTO>>
        +String? search
        +String? city
        +Integer? page
        +Integer? pageSize
    }

    class CompanyDto {
        <<response DTO>>
        +String id
        +String name
        +String category
        +String city
        +String address
        +Number? rating
        +Integer reviewsCount
        +String? site
        +String? phone
    }

    class SearchCompaniesResponse {
        <<response DTO>>
        +List~CompanyDto~ items
        +Integer total
        +List~String~ cities
    }

    class CompanySource {
        <<input port>>
        +sourceId() String
        +records() AsyncIterable~RawRecord~
    }

    class RecordValidator {
        <<port>>
        +validate(rawRecord) ValidationResult
    }

    class RecordNormalizerPort {
        <<port>>
        +normalize(record) NormalizationResult
    }

    class CompanyRepository {
        <<output port>>
        +upsertMany(companies, batchSize) List~UpsertResult~
        +search(spec) CompanySearchResult
    }

    class ReportWriter {
        <<output port>>
        +writeRejected(record) void
        +writeReport(report) void
        +writeAnomalies(report) void
    }

    class CompanyDtoMapperPort {
        <<output mapper port>>
        +toDto(company) CompanyDto
    }

    class CompanyDeduplicator {
        <<application service>>
        +accept(company, sourceOrder) DeduplicationStatus
        +valuesInSourceOrder() List~Company~
    }

    class DeduplicationStatus {
        <<enumeration>>
        NEW
        DUPLICATE_REPLACED
    }

    class CompanyIngestionPipeline {
        <<application service>>
        +run(source) ImportReport
    }

    class ImportCompaniesUseCase {
        <<use case>>
        +execute(source) ImportReport
    }

    class AuditCsvUseCase {
        <<use case>>
        +execute(source) ImportReport
    }

    class SearchCompaniesUseCase {
        <<use case>>
        +execute(request) SearchCompaniesResponse
    }
}

namespace Interface_Adapters {
    class ZodRecordValidator {
        <<adapter>>
        -ZodSchema schema
        +validate(rawRecord) ValidationResult
    }

    class RecordNormalizer {
        <<adapter>>
        +normalize(record) NormalizationResult
    }

    class CompanyDtoMapper {
        <<adapter>>
        +toDto(company) CompanyDto
    }

    class CompanyRequestMapper {
        <<adapter>>
        +fromSearchParams(params) SearchCompaniesRequest
    }
}

namespace Infrastructure_UI {
    class JsonPagesSource {
        <<source adapter>>
        -Path directory
        +sourceId() String
        +records() AsyncIterable~RawRecord~
    }

    class CsvSource {
        <<source adapter>>
        -Path file
        +sourceId() String
        +records() AsyncIterable~RawRecord~
    }

    class PgCompanyRepository {
        <<repository adapter>>
        -PgPool pool
        +upsertMany(companies, batchSize) List~UpsertResult~
        +search(spec) CompanySearchResult
    }

    class FileReportWriter {
        <<report adapter>>
        -Path outputDirectory
        +writeRejected(record) void
        +writeReport(report) void
        +writeAnomalies(report) void
    }

    class PostgreSQL {
        <<database>>
        companies
        PK id
    }

    class NextCompaniesServerComponent {
        <<Next.js App Router UI>>
        +render(searchParams) HTML
    }

    class ImportCompaniesCli {
        <<CLI client>>
        +run(dataDirectory) ExitCode
    }

    class AuditCsvCli {
        <<CLI client>>
        +run(csvPath) ExitCode
    }
}

Company "1" *-- "0..1" Rating : rating
Company "1" *-- "1" ReviewsCount : reviewsCount
NormalizationRules ..> NormalizedCity
ValidationIssue --> IssueSeverity

ValidationResult "1" o-- "0..*" ValidationIssue : issues
ValidationResult "1" o-- "0..1" ValidatedCompanyRecord : record
NormalizationResult "1" o-- "0..*" ValidationIssue : issues
NormalizationResult "1" o-- "0..1" Company : company
RejectedRecord "1" *-- "1" RawRecord
RejectedRecord "1" *-- "1..*" ValidationIssue
ImportReport --> ImportStatus
ImportReport ..> ValidationIssue : summarizes
UpsertResult --> UpsertStatus
CompanySearchResult "1" o-- "0..*" Company
SearchCompaniesResponse "1" o-- "0..*" CompanyDto
CompanyDeduplicator --> DeduplicationStatus

CompanyIngestionPipeline ..> CompanySource
CompanyIngestionPipeline ..> RecordValidator
CompanyIngestionPipeline ..> RecordNormalizerPort
CompanyIngestionPipeline ..> CompanyRepository
CompanyIngestionPipeline ..> ReportWriter
CompanyIngestionPipeline ..> CompanyDeduplicator
CompanyIngestionPipeline ..> ImportReport

ImportCompaniesUseCase ..> CompanyIngestionPipeline
ImportCompaniesUseCase ..> CompanySource
ImportCompaniesUseCase ..> ReportWriter

AuditCsvUseCase ..> CompanyIngestionPipeline
AuditCsvUseCase ..> CompanySource
AuditCsvUseCase ..> ReportWriter

SearchCompaniesUseCase ..> CompanyRepository
SearchCompaniesUseCase ..> CompanyDtoMapperPort
SearchCompaniesUseCase ..> NormalizationRules
SearchCompaniesUseCase ..> SearchCompaniesRequest
SearchCompaniesUseCase ..> SearchCompaniesResponse

ZodRecordValidator ..|> RecordValidator
ZodRecordValidator ..> RawRecord
ZodRecordValidator ..> ValidatedCompanyRecord
ZodRecordValidator ..> ValidationIssue

RecordNormalizer ..|> RecordNormalizerPort
RecordNormalizer ..> NormalizationRules
RecordNormalizer ..> Company
RecordNormalizer ..> Rating
RecordNormalizer ..> ReviewsCount

CompanyDtoMapper ..|> CompanyDtoMapperPort
CompanyDtoMapper ..> Company
CompanyDtoMapper ..> CompanyDto
CompanyRequestMapper ..> SearchCompaniesRequest

JsonPagesSource ..|> CompanySource
JsonPagesSource ..> RawRecord
CsvSource ..|> CompanySource
CsvSource ..> RawRecord

PgCompanyRepository ..|> CompanyRepository
PgCompanyRepository --> PostgreSQL
PgCompanyRepository ..> Company
FileReportWriter ..|> ReportWriter
FileReportWriter ..> RejectedRecord
FileReportWriter ..> ImportReport

NextCompaniesServerComponent ..> CompanyRequestMapper
NextCompaniesServerComponent ..> SearchCompaniesUseCase
ImportCompaniesCli ..> JsonPagesSource
ImportCompaniesCli ..> ImportCompaniesUseCase
AuditCsvCli ..> CsvSource
AuditCsvCli ..> AuditCsvUseCase

note for Company "id matches ^c_[0-9]{6}$ and is immutable. Required normalized strings are non-empty."
note for Rating "Finite value in the inclusive range 0..5."
note for ReviewsCount "Integer value greater than or equal to zero."
note for NormalizationRules "NFKC, trim and whitespace collapse. City aliases use a case-insensitive canonical dictionary."
note for CompanyDeduplicator "Last valid record wins according to deterministic sourceOrder."
note for PostgreSQL "Primary key id guarantees cross-run deduplication and idempotent upsert."
```

### Последовательность импорта

```mermaid
sequenceDiagram
autonumber

actor CLI as Import CLI
participant UC as ImportCompaniesUseCase
participant P as CompanyIngestionPipeline
participant S as CompanySource
participant V as RecordValidator
participant N as RecordNormalizer
participant D as CompanyDeduplicator
participant R as CompanyRepository
participant DB as PostgreSQL
participant W as ReportWriter
participant REP as ImportReport

CLI->>UC: execute(source)
UC->>P: run(source)
P->>REP: start(sourceId)
P->>S: records()

loop Для каждого RawRecord в детерминированном порядке
    S-->>P: RawRecord(sourceRef, sourceOrder, payload)
    P->>REP: read++

    P->>V: validate(rawRecord)
    V-->>P: ValidationResult(record, issues)

    alt Есть ValidationIssue с severity ERROR
        P->>W: writeRejected(rawRecord, issues)
        P->>REP: rejectedRows++ and recordIssue(issues)
    else Структура записи валидна
        P->>N: normalize(validatedRecord)
        N->>N: trim, NFKC, canonicalCity
        N->>N: create Rating and ReviewsCount
        N->>N: create Company
        N-->>P: NormalizationResult(company, issues)

        alt Нормализация или доменный инвариант дал ERROR
            P->>W: writeRejected(rawRecord, issues)
            P->>REP: rejectedRows++ and recordIssue(issues)
        else Получена валидная Company
            P->>REP: valid++ and record WARNINGs
            P->>D: accept(company, sourceOrder)
            D-->>P: NEW or DUPLICATE_REPLACED

            alt DUPLICATE_REPLACED
                P->>REP: duplicates++
                Note over D: Последняя валидная запись<br/>в sourceOrder заменяет предыдущую
            end
        end
    end
end

P->>D: valuesInSourceOrder()
D-->>P: unique normalized companies
P->>REP: unique = companies.length
P->>R: upsertMany(companies, 500)
R->>DB: BEGIN

loop Для каждой уникальной Company
    R->>DB: parameterized INSERT ... ON CONFLICT (id) DO UPDATE
    DB-->>R: INSERTED, UPDATED or UNCHANGED
end

alt Весь batch записан успешно
    R->>DB: COMMIT
    R-->>P: List of UpsertResult
    P->>REP: aggregate inserted, updated, unchanged
    P->>REP: finish(SUCCEEDED)
    P-->>UC: ImportReport
    UC->>W: writeReport(report)
    UC-->>CLI: ImportReport
else Ошибка PostgreSQL
    R->>DB: ROLLBACK
    R--xP: RepositoryError
    P->>REP: persisted counters = 0
    P->>REP: finish(FAILED)
    P--xUC: ImportFailedError(report)
    UC->>W: writeReport(failed report)
    UC--xCLI: non-zero exit code and failed report
end
```

### Последовательность `/companies`

```mermaid
sequenceDiagram
autonumber

actor B as Browser
participant SC as Next.js /companies Server Component
participant QM as CompanyRequestMapper
participant UC as SearchCompaniesUseCase
participant NR as NormalizationRules
participant R as CompanyRepository
participant DB as PostgreSQL
participant M as CompanyDtoMapper

B->>SC: GET /companies?search=&city=&page=
SC->>QM: fromSearchParams(searchParams)
QM-->>SC: SearchCompaniesRequest
SC->>UC: execute(request)

UC->>NR: trim search and canonicalCity(city)
NR-->>UC: CompanySearchSpec(search, city, limit, offset)
UC->>R: search(spec)

par Parameterized data query
    R->>DB: SELECT rows<br/>ILIKE escaped $1 and city $2<br/>ORDER BY name, id LIMIT $3 OFFSET $4
and Parameterized count query
    R->>DB: SELECT count(*)<br/>with the same $1 and $2 filters
and City filter query
    R->>DB: SELECT DISTINCT city ORDER BY city
end
DB-->>R: company rows, total and cities
R-->>UC: CompanySearchResult

loop Для каждой Company
    UC->>M: toDto(company)
    M-->>UC: CompanyDto
end

UC-->>SC: SearchCompaniesResponse
SC-->>B: Server-rendered semantic HTML table
```

## Проверки

```bash
pnpm lint
pnpm test
pnpm build
```

Дополнительно тестируется:

- невозможность создать некорректные `Rating` и `ReviewsCount`;
- нормализация строк;
- стратегия «последняя валидная запись побеждает»;
- экранирование `%`, `_`, `\` для `ILIKE`;
- отсутствие пользовательского ввода в SQL-тексте;
- декодирование CSV;
- реальный повторный импорт без дублей.

## Безопасность

- `.env` и входные данные исключены из Git;
- `DATABASE_URL` валидируется Zod при загрузке серверного DB-модуля;
- `pg.Pool` создаётся только в `src/infrastructure/db/pool.ts`;
- поиск использует только `$1..$4`;
- пользовательский ввод не конкатенируется с SQL;
- внешние ссылки получают `target="_blank"` и `rel="noopener noreferrer"`;
- error-страница не выводит детали подключения или исключений.
