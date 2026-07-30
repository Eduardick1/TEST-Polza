import type { Company } from "@/domain/company";

export type DeduplicationStatus = "NEW" | "DUPLICATE_REPLACED";

interface Candidate {
  readonly company: Company;
  readonly sourceOrder: number;
}

/** Keeps the last valid company for each id in deterministic source order. */
export class CompanyDeduplicator {
  private readonly candidates = new Map<string, Candidate>();

  accept(company: Company, sourceOrder: number): DeduplicationStatus {
    const current = this.candidates.get(company.id);

    if (current === undefined) {
      this.candidates.set(company.id, { company, sourceOrder });
      return "NEW";
    }

    if (sourceOrder >= current.sourceOrder) {
      this.candidates.set(company.id, { company, sourceOrder });
    }

    return "DUPLICATE_REPLACED";
  }

  valuesInSourceOrder(): readonly Company[] {
    return [...this.candidates.values()]
      .sort((left, right) => left.sourceOrder - right.sourceOrder)
      .map(({ company }) => company);
  }
}
