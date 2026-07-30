import type { ImportReport } from "@/application/models/import-report";
import type { CompanySource } from "@/application/ports/company-source";
import type { ReportWriter } from "@/application/ports/report-writer";
import {
  type CompanyIngestionPipeline,
  ImportFailedError,
} from "@/application/services/company-ingestion-pipeline";

/** Application entry point for the standard JSON company import. */
export class ImportCompaniesUseCase {
  constructor(
    private readonly pipeline: CompanyIngestionPipeline,
    private readonly reportWriter: ReportWriter,
  ) {}

  async execute(source: CompanySource): Promise<ImportReport> {
    try {
      const report = await this.pipeline.run(source);
      await this.reportWriter.writeReport(report);
      return report;
    } catch (error) {
      if (error instanceof ImportFailedError) {
        await this.reportWriter.writeReport(error.report);
      }

      throw error;
    }
  }
}
