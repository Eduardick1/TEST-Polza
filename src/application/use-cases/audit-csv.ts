import type { ImportReport } from "@/application/models/import-report";
import type { CompanySource } from "@/application/ports/company-source";
import type { ReportWriter } from "@/application/ports/report-writer";
import type { CompanyIngestionPipeline } from "@/application/services/company-ingestion-pipeline";

/** Quarantine import that also materializes the human-readable anomaly report. */
export class AuditCsvUseCase {
  constructor(
    private readonly pipeline: CompanyIngestionPipeline,
    private readonly reportWriter: ReportWriter,
  ) {}

  async execute(source: CompanySource): Promise<ImportReport> {
    const report = await this.pipeline.run(source);
    await this.reportWriter.writeAnomalies(report);
    return report;
  }
}
