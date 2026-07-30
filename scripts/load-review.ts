import path from "node:path";

import {
  CompanyIngestionPipeline,
  ImportFailedError,
} from "@/application/services/company-ingestion-pipeline";
import { AuditCsvUseCase } from "@/application/use-cases/audit-csv";
import { pool } from "@/infrastructure/db/pool";
import { PgCompanyRepository } from "@/infrastructure/repositories/pg-company-repository";
import { FileReportWriter } from "@/infrastructure/reporting/file-report-writer";
import { CsvSource } from "@/infrastructure/sources/csv-source";
import { RecordNormalizer } from "@/interface-adapters/record-normalizer";
import { ZodRecordValidator } from "@/interface-adapters/zod-record-validator";

const file = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? "data_pack/review.csv";
const reportWriter = new FileReportWriter(
  path.resolve("reports", "review-audit"),
  path.resolve("ANOMALIES.md"),
);
const pipeline = new CompanyIngestionPipeline(
  new ZodRecordValidator(),
  new RecordNormalizer(),
  new PgCompanyRepository(pool),
  reportWriter,
);
const useCase = new AuditCsvUseCase(pipeline, reportWriter);

try {
  const report = await useCase.execute(new CsvSource(file));

  console.log("CSV audit completed");
  console.table({
    read: report.read,
    valid: report.valid,
    unique: report.unique,
    duplicates: report.duplicates,
    inserted: report.inserted,
    updated: report.updated,
    unchanged: report.unchanged,
    rejectedRows: report.rejectedRows,
  });
  console.log("ANOMALIES.md generated.");
} catch (error) {
  if (error instanceof ImportFailedError) {
    console.error("CSV audit failed.", error.cause);
  } else {
    console.error("CSV audit failed.", error);
  }

  process.exitCode = 1;
} finally {
  await pool.end();
}
