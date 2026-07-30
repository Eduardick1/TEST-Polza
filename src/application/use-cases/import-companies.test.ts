import { describe, expect, it, vi } from "vitest";

import type { ImportReport } from "@/application/models/import-report";
import type { RejectedRecord } from "@/application/models/rejected-record";
import type { CompanyRepository } from "@/application/ports/company-repository";
import type { CompanySource } from "@/application/ports/company-source";
import type { ReportWriter } from "@/application/ports/report-writer";
import { CompanyIngestionPipeline } from "@/application/services/company-ingestion-pipeline";
import { RecordNormalizer } from "@/interface-adapters/record-normalizer";
import { ZodRecordValidator } from "@/interface-adapters/zod-record-validator";

import { ImportCompaniesUseCase } from "./import-companies";

describe("ImportCompaniesUseCase", () => {
  it("keeps the last valid duplicate and persists unique companies", async () => {
    const upsertMany = vi.fn<CompanyRepository["upsertMany"]>(async (companies) =>
      companies.map((company) => ({ companyId: company.id, status: "INSERTED" as const })),
    );
    const repository: CompanyRepository = {
      upsertMany,
      search: vi.fn<CompanyRepository["search"]>(),
    };
    const writer = new MemoryReportWriter();
    const pipeline = new CompanyIngestionPipeline(
      new ZodRecordValidator(),
      new RecordNormalizer(),
      repository,
      writer,
    );
    const useCase = new ImportCompaniesUseCase(pipeline, writer);
    const report = await useCase.execute(new FakeSource());

    expect(report).toMatchObject({
      read: 3,
      valid: 3,
      unique: 2,
      duplicates: 1,
      inserted: 2,
      rejectedRows: 0,
    });
    expect(upsertMany).toHaveBeenCalledOnce();

    const companies = upsertMany.mock.calls[0]?.[0];
    expect(companies).toHaveLength(2);
    expect(companies?.find(({ id }) => id === "c_000001")?.name).toBe("Last value");
  });
});

class FakeSource implements CompanySource {
  sourceId(): string {
    return "test-source";
  }

  async *records() {
    const payloads = [
      companyPayload("c_000001", "First value"),
      companyPayload("c_000002", "Second company"),
      companyPayload("c_000001", "Last value"),
    ];

    for (const [sourceOrder, payload] of payloads.entries()) {
      yield {
        sourceId: this.sourceId(),
        sourceRef: `row-${sourceOrder + 1}`,
        sourceOrder,
        payload,
      };
    }
  }
}

class MemoryReportWriter implements ReportWriter {
  readonly rejected: RejectedRecord[] = [];
  report: ImportReport | null = null;

  async writeRejected(record: RejectedRecord): Promise<void> {
    this.rejected.push(record);
  }

  async writeReport(report: ImportReport): Promise<void> {
    this.report = report;
  }

  async writeAnomalies(): Promise<void> {}
}

function companyPayload(id: string, name: string) {
  return {
    id,
    name,
    category: "Category",
    city: "Москва",
    address: "Address",
    rating: 4.5,
    reviews_count: 10,
    site: null,
    phone: null,
  };
}
