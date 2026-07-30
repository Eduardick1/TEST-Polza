import type { ValidationIssue } from "@/domain/validation-issue";

import type { RawRecord } from "./raw-record";

/** Raw input and every machine-readable reason for its rejection. */
export interface RejectedRecord {
  readonly rawRecord: RawRecord;
  readonly issues: readonly ValidationIssue[];
}
