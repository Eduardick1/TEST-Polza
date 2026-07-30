import type { RawRecord } from "@/application/models/raw-record";
import type { ValidationResult } from "@/application/models/validation";

/** Validates untrusted boundary records without throwing for row-level errors. */
export interface RecordValidator {
  validate(rawRecord: RawRecord): ValidationResult;
}
