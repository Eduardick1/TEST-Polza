import type { NormalizationResult, ValidatedCompanyRecord } from "@/application/models/validation";

/** Converts validated source data into a domain Company. */
export interface RecordNormalizerPort {
  normalize(record: ValidatedCompanyRecord): NormalizationResult;
}
