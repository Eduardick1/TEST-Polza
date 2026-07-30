import type { Company } from "@/domain/company";

export const COMPANY_SORT_FIELDS = ["name", "category", "city", "rating", "reviewsCount"] as const;
export type CompanySortField = (typeof COMPANY_SORT_FIELDS)[number];

export const SORT_DIRECTIONS = ["asc", "desc"] as const;
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

export const DEFAULT_COMPANY_SORT: CompanySortField = "name";
export const DEFAULT_SORT_DIRECTION: SortDirection = "asc";

/** Normalized repository search criteria. */
export interface CompanySearchSpec {
  readonly search: string | null;
  readonly canonicalCity: string | null;
  readonly sort: CompanySortField;
  readonly direction: SortDirection;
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
  readonly sort?: CompanySortField;
  readonly direction?: SortDirection;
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
