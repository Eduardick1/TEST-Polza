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

/** Transport-independent input contract for company search clients. */
export interface SearchCompaniesRequest {
  readonly search?: string;
  readonly city?: string;
  readonly page?: number;
  readonly pageSize?: number;
}

/** Serializable company representation returned to UI and CLI clients. */
export interface CompanyDto {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly city: string;
  readonly address: string;
  readonly rating: number | null;
  readonly reviewsCount: number;
  readonly site: string | null;
  readonly phone: string | null;
}

/** Transport-independent response contract for company search clients. */
export interface SearchCompaniesResponse {
  readonly items: readonly CompanyDto[];
  readonly total: number;
  readonly cities: readonly string[];
}
