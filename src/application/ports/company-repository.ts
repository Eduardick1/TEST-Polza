import type { CompanySearchResult, CompanySearchSpec } from "@/application/models/company-search";
import type { UpsertResult } from "@/application/models/upsert-result";
import type { Company } from "@/domain/company";

/**
 * Output port for company persistence and server-side search.
 *
 * Application and domain layers depend only on this interface; PostgreSQL is
 * one replaceable infrastructure implementation.
 */
export interface CompanyRepository {
  /** Atomically upserts normalized, deduplicated companies by natural key. */
  upsertMany(companies: readonly Company[], batchSize?: number): Promise<readonly UpsertResult[]>;

  /** Returns companies matching normalized search criteria. */
  search(spec: CompanySearchSpec): Promise<CompanySearchResult>;
}
