import type { Company } from "@/domain/company";

/** Normalized repository search criteria. */
export interface CompanySearchSpec {
  readonly search: string | null;
  readonly canonicalCity: string | null;
  readonly limit: number;
  readonly offset: number;
}

/** Domain entities and total count returned by the repository. */
export interface CompanySearchResult {
  readonly items: readonly Company[];
  readonly total: number;
  readonly cities: readonly string[];
}
