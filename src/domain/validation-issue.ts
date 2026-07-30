/** Severity levels approved by the architecture SSOT. */
export type IssueSeverity = "ERROR" | "WARNING";

/** Type-only scaffold for a machine-readable validation issue. */
export interface ValidationIssue {
  readonly severity: IssueSeverity;
  readonly code: string;
  readonly field: string;
  readonly rawValue: unknown;
}
