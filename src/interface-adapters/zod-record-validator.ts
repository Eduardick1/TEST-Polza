import type { RawRecord } from "@/application/models/raw-record";
import type { ValidatedCompanyRecord, ValidationResult } from "@/application/models/validation";
import type { RecordValidator } from "@/application/ports/record-validator";
import type { ValidationIssue } from "@/domain/validation-issue";

import { RawCompanySchema } from "./schemas";

/** Zod adapter for structural validation of one raw company record. */
export class ZodRecordValidator implements RecordValidator {
  validate(rawRecord: RawRecord): ValidationResult {
    const result = RawCompanySchema.safeParse(rawRecord.payload);

    if (!result.success) {
      return {
        record: null,
        issues: result.error.issues.map<ValidationIssue>((issue) => ({
          severity: "ERROR",
          code: `ZOD_${issue.code.toUpperCase()}`,
          field: issue.path.join(".") || "$record",
          rawValue: rawRecord.payload,
        })),
      };
    }

    const record: ValidatedCompanyRecord = {
      id: result.data.id,
      name: result.data.name,
      category: result.data.category,
      city: result.data.city,
      address: result.data.address,
      rating: result.data.rating,
      reviewsCount: result.data.reviews_count,
      site: result.data.site,
      phone: result.data.phone,
    };

    return { record, issues: [] };
  }
}
