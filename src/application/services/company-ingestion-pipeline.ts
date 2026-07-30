import type { ImportReport } from "@/application/models/import-report";
import type { RejectedRecord } from "@/application/models/rejected-record";
import { hasErrors } from "@/application/models/validation";
import type { CompanyRepository } from "@/application/ports/company-repository";
import type { CompanySource } from "@/application/ports/company-source";
import type { RecordNormalizerPort } from "@/application/ports/record-normalizer";
import type { RecordValidator } from "@/application/ports/record-validator";
import type { ReportWriter } from "@/application/ports/report-writer";
import type { ValidationIssue } from "@/domain/validation-issue";

import { CompanyDeduplicator } from "./company-deduplicator";

export class ImportFailedError extends Error {
  constructor(
    readonly report: ImportReport,
    options: ErrorOptions,
  ) {
    super("Company import failed.", options);
    this.name = "ImportFailedError";
  }
}

/** Shared validation, normalization, deduplication and persistence workflow. */
export class CompanyIngestionPipeline {
  constructor(
    private readonly validator: RecordValidator,
    private readonly normalizer: RecordNormalizerPort,
    private readonly repository: CompanyRepository,
    private readonly reportWriter: ReportWriter,
  ) {}

  async run(source: CompanySource): Promise<ImportReport> {
    const startedAt = new Date();
    const deduplicator = new CompanyDeduplicator();
    const issuesByCode: Record<string, number> = {};
    const rejected: ValidationIssue[] = [];
    let read = 0;
    let valid = 0;
    let rejectedRows = 0;
    let duplicates = 0;
    let unique = 0;

    const recordIssues = (issues: readonly ValidationIssue[]): void => {
      for (const issue of issues) {
        issuesByCode[issue.code] = (issuesByCode[issue.code] ?? 0) + 1;
      }
    };

    const reject = async (record: RejectedRecord): Promise<void> => {
      rejectedRows += 1;
      rejected.push(...record.issues.filter((issue) => issue.severity === "ERROR"));
      await this.reportWriter.writeRejected(record);
    };

    try {
      for await (const rawRecord of source.records()) {
        read += 1;
        const validation = this.validator.validate(rawRecord);
        recordIssues(validation.issues);

        if (validation.record === null || hasErrors(validation.issues)) {
          await reject({ rawRecord, issues: validation.issues });
          continue;
        }

        const normalization = this.normalizer.normalize(validation.record);
        recordIssues(normalization.issues);

        if (normalization.company === null || hasErrors(normalization.issues)) {
          await reject({ rawRecord, issues: normalization.issues });
          continue;
        }

        valid += 1;
        const status = deduplicator.accept(normalization.company, rawRecord.sourceOrder);

        if (status === "DUPLICATE_REPLACED") {
          duplicates += 1;
        }
      }

      const companies = deduplicator.valuesInSourceOrder();
      unique = companies.length;
      const upsertResults = await this.repository.upsertMany(companies, 500);
      const persisted = countUpsertStatuses(upsertResults);
      const report = createReport({
        sourceId: source.sourceId(),
        status: "SUCCEEDED",
        startedAt,
        read,
        valid,
        rejectedRows,
        duplicates,
        unique,
        ...persisted,
        rejected,
        issuesByCode,
      });

      await this.reportWriter.writeReport(report);
      return report;
    } catch (cause) {
      const report = createReport({
        sourceId: source.sourceId(),
        status: "FAILED",
        startedAt,
        read,
        valid,
        rejectedRows,
        duplicates,
        unique,
        inserted: 0,
        updated: 0,
        unchanged: 0,
        rejected,
        issuesByCode,
      });

      await this.reportWriter.writeReport(report);
      throw new ImportFailedError(report, { cause });
    }
  }
}

interface ReportData extends Omit<ImportReport, "finishedAt"> {
  readonly finishedAt?: Date | null;
}

function createReport(data: ReportData): ImportReport {
  return {
    ...data,
    finishedAt: data.finishedAt ?? new Date(),
    rejected: [...data.rejected],
    issuesByCode: { ...data.issuesByCode },
  };
}

function countUpsertStatuses(results: readonly { readonly status: string }[]): {
  inserted: number;
  updated: number;
  unchanged: number;
} {
  return results.reduce(
    (counts, result) => {
      if (result.status === "INSERTED") {
        counts.inserted += 1;
      } else if (result.status === "UPDATED") {
        counts.updated += 1;
      } else if (result.status === "UNCHANGED") {
        counts.unchanged += 1;
      }

      return counts;
    },
    { inserted: 0, updated: 0, unchanged: 0 },
  );
}
