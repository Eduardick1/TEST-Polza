import type { ImportReport } from "@/application/models/import-report";
import type { CompanySource } from "@/application/ports/company-source";
import type { CompanyIngestionPipeline } from "@/application/services/company-ingestion-pipeline";

/** Application entry point for the standard JSON company import. */
export class ImportCompaniesUseCase {
  constructor(private readonly pipeline: CompanyIngestionPipeline) {}

  execute(source: CompanySource): Promise<ImportReport> {
    return this.pipeline.run(source);
  }
}
