import type { NormalizationResult, ValidatedCompanyRecord } from "@/application/models/validation";
import type { RecordNormalizerPort } from "@/application/ports/record-normalizer";
import { Company } from "@/domain/company";
import { DomainValidationError } from "@/domain/domain-validation-error";
import { canonicalCity, emptyToNull, requiredText } from "@/domain/normalization-rules";
import type { ValidationIssue } from "@/domain/validation-issue";

/** Applies shared normalization rules and constructs the Company aggregate. */
export class RecordNormalizer implements RecordNormalizerPort {
  normalize(record: ValidatedCompanyRecord): NormalizationResult {
    const issues: ValidationIssue[] = [];

    try {
      const city = canonicalCity(record.city);

      if (!city.aliasMatched) {
        issues.push({
          severity: "WARNING",
          code: "CITY_UNMAPPED",
          field: "city",
          rawValue: record.city,
        });
      }

      const company = Company.create({
        id: record.id,
        name: requiredText(record.name, "name"),
        category: requiredText(record.category, "category"),
        city: city.value,
        address: requiredText(record.address, "address"),
        rating: record.rating,
        reviewsCount: record.reviewsCount,
        site: emptyToNull(record.site),
        phone: emptyToNull(record.phone),
      });

      return { company, issues };
    } catch (error) {
      if (error instanceof DomainValidationError) {
        issues.push({
          severity: "ERROR",
          code: error.code,
          field: error.field,
          rawValue: error.rawValue,
        });

        return { company: null, issues };
      }

      throw error;
    }
  }
}
