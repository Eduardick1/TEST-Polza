/** Persistence outcome for one company in an idempotent batch upsert. */
export type UpsertStatus = "INSERTED" | "UPDATED" | "UNCHANGED";

/** Type-only output model returned by CompanyRepository. */
export interface UpsertResult {
  readonly companyId: string;
  readonly status: UpsertStatus;
}
