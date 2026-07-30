import type { Company } from "@/domain/company";
import type { ValidationIssue } from "@/domain/validation-issue";

export interface ValidatedCompanyRecord {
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

export interface ValidationResult {
  readonly record: ValidatedCompanyRecord | null;
  readonly issues: readonly ValidationIssue[];
}

export interface NormalizationResult {
  readonly company: Company | null;
  readonly issues: readonly ValidationIssue[];
}

export function hasErrors(issues: readonly ValidationIssue[]): boolean {
  return issues.some((issue) => issue.severity === "ERROR");
}
