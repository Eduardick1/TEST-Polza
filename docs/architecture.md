# Архитектура микро-приложения «Каталог компаний»

> **Статус:** утверждено  
> **Роль документа:** Single Source of Truth (SSOT)

Весь последующий код, API и тесты должны соответствовать этому документу. Любое
отклонение сначала оформляется как предлагаемое изменение архитектуры и только
после утверждения отражается в реализации.

## Контекст

Система решает три задачи:

1. Импортирует 20 JSON-страниц из `/data_pack/` во внутреннее хранилище
   PostgreSQL с валидацией, нормализацией, дедупликацией и идемпотентным upsert
   по натуральному ключу компании.
2. Отображает на Next.js App Router страницу `/companies` с серверной загрузкой,
   поиском по названию и фильтром по городу.
3. Импортирует подозрительную выгрузку `review.csv` через карантинный пайплайн,
   сохраняет невалидные записи с машиночитаемыми причинами и формирует итоговый
   отчёт и `ANOMALIES.md`.

Архитектура следует Clean Architecture. Зависимости направлены внутрь:

```text
Infrastructure/UI → Interface Adapters → Application → Domain
```

Реализация внешнего порта также считается зависимостью внешнего слоя от
интерфейса Application, а не обратной зависимостью ядра от инфраструктуры.

Контракт приложения не привязан к HTTP: клиенты вызывают типизированные
`execute(request): response`. Сейчас клиентами являются Next.js Server Component
и CLI; позднее поверх тех же контрактов можно добавить REST, GraphQL или другой
UI.

## Ключевые сущности и бизнес-правила

### Company

`Company` — доменная сущность с натуральным ключом `id`.

- `id` соответствует `^c_\d{6}$` и после создания не меняется.
- `name`, `category`, `city`, `address` обязательны и после нормализации не
  пусты.
- `rating` — `Rating | null`.
- `reviewsCount` — `ReviewsCount`.
- `site` и `phone` допускают `null`; пустые строки преобразуются в `null`.
- Некорректный URL сайта считается ошибкой.
- Формат телефона пока не ограничивается: выполняется только очистка пробелов и
  преобразование пустого значения в `null`.

### Rating

`Rating` — неизменяемый value object: конечное число в диапазоне `0..5`
включительно.

### ReviewsCount

`ReviewsCount` — неизменяемый value object: целое число `>= 0`.

### RawRecord

`RawRecord` — недоверенная запись на границе приложения. Содержит исходный
payload и координаты источника: файл, страницу, строку и порядковый номер.

### ValidationIssue

`ValidationIssue` — машиночитаемый результат проверки:

- `ERROR` отклоняет запись;
- `WARNING` не блокирует импорт, но попадает в отчёт;
- `code` является стабильным программным идентификатором причины;
- `field` и `rawValue` дают контекст ошибки.

### ImportReport

`ImportReport` — результат одного запуска: статус, количество прочитанных,
валидных, отклонённых и дублирующихся строк, результаты upsert и агрегация
проблем по кодам.

### Правила нормализации и импорта

1. Для строк выполняются Unicode NFKC, `trim` и схлопывание повторных пробелов.
2. Обязательная строка после очистки не может быть пустой.
3. Город приводится к каноническому имени через регистронезависимый словарь
   алиасов.
4. Неизвестный непустой город сохраняется в очищенном виде и получает
   `CITY_UNMAPPED` уровня `WARNING`.
5. Такой же алгоритм канонизации города применяется к фильтру `/companies`.
6. Дубликаты внутри одного запуска определяются по `Company.id`. Побеждает
   последняя валидная запись в детерминированном порядке источника:
   файл/страница, затем позиция записи.
7. Между запусками идемпотентность обеспечивается `UPSERT` по первичному ключу
   `id`. Равные данные дают результат `UNCHANGED`.
8. Запись в PostgreSQL выполняется одной транзакцией после валидации,
   нормализации и дедупликации всех входных строк.

## UML: Class Diagram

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
        +CompanySortField sort
        +SortDirection direction
        +Integer limit
        +Integer offset
    }

    class CompanySortField {
        <<enumeration>>
        name
        category
        city
        rating
        reviewsCount
    }

    class SortDirection {
        <<enumeration>>
        asc
        desc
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
        +CompanySortField? sort
        +SortDirection? direction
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
CompanySearchSpec --> CompanySortField
CompanySearchSpec --> SortDirection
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

## UML: импорт выгрузки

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

`AuditCsvUseCase` использует тот же `CompanyIngestionPipeline` с `CsvSource`.
После завершения он дополнительно вызывает
`ReportWriter.writeAnomalies(report)`. Отклонённые записи сохраняются как
исходный `RawRecord` вместе со списком `ValidationIssue`, поэтому одна строка
может иметь несколько причин отклонения.

## UML: серверный запрос `/companies`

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

B->>SC: GET /companies?search=&city=&page=&sort=&direction=
SC->>QM: fromSearchParams(searchParams)
QM-->>SC: SearchCompaniesRequest
SC->>UC: execute(request)

UC->>NR: trim search and canonicalCity(city)
NR-->>UC: CompanySearchSpec(search, city, limit, offset)
UC->>R: search(spec)

par Parameterized data query
    R->>DB: SELECT rows<br/>ILIKE escaped $1 and city $2<br/>ORDER BY allowlisted $5/$6, name, id<br/>LIMIT $3 OFFSET $4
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

Поиск — регистронезависимое вхождение в название с экранированием SQL
wildcard-символов. Фильтр города — точное совпадение канонического значения.
Запросы параметризованы. Сортировка разрешена только по закрытому набору
`name | category | city | rating | reviewsCount` и направлениям `asc | desc`;
значения передаются SQL-параметрами и выбирают статические `CASE`-ветки, поэтому
пользовательский ввод не становится SQL-идентификатором. При равенстве основного
поля порядок стабилизируется по `name`, затем `id`; `NULL`-рейтинги всегда идут
после числовых значений.
Пагинация преобразуется в `limit`/`offset` внутри use case. Список городов
получается отдельным `SELECT DISTINCT city ORDER BY city`. Бизнес-логика в
браузер не переносится: Server Component выполняет поиск и рендер, а
необязательный клиентский debounce-компонент изменяет только URL. Обычная
GET-форма и ссылки в заголовках таблицы остаются полноценными клиентами use case
при выключенном JavaScript. Сортировка хранится в URL и при её смене пагинация
сбрасывается на первую страницу.
