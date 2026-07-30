import path from "node:path";

import {
  CompanyIngestionPipeline,
  ImportFailedError,
} from "@/application/services/company-ingestion-pipeline";
import { ImportCompaniesUseCase } from "@/application/use-cases/import-companies";
import { pool } from "@/infrastructure/db/pool";
import { PgCompanyRepository } from "@/infrastructure/repositories/pg-company-repository";
import { FileReportWriter } from "@/infrastructure/reporting/file-report-writer";
import { JsonPagesSource } from "@/infrastructure/sources/json-pages-source";
import { RecordNormalizer } from "@/interface-adapters/record-normalizer";
import { ZodRecordValidator } from "@/interface-adapters/zod-record-validator";

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const directory = args.find((arg) => !arg.startsWith("--")) ?? "data";
const source = new JsonPagesSource(directory);
const reportWriter = new FileReportWriter(path.resolve("reports", "json-import"));
const repository = new PgCompanyRepository(pool);
const pipeline = new CompanyIngestionPipeline(
  new ZodRecordValidator(),
  new RecordNormalizer(),
  repository,
  reportWriter,
);
const useCase = new ImportCompaniesUseCase(pipeline, reportWriter);

try {
  const report = await useCase.execute(source);

  console.log("JSON import completed");
  console.table({
    read: report.read,
    unique: report.unique,
    inserted: report.inserted,
    updated: report.updated,
    unchanged: report.unchanged,
    rejected: report.rejectedRows,
  });

  if (strict && report.rejectedRows > 0) {
    process.exitCode = 1;
  }
} catch (error) {
  if (error instanceof ImportFailedError) {
    console.error("JSON import failed.", error.cause);
  } else {
    console.error("JSON import failed.", error);
  }

  process.exitCode = 1;
} finally {
  await pool.end();
}
