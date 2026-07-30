import type { ValidationIssue } from "@/domain/validation-issue";

/** Lifecycle states of one import execution. */
export type ImportStatus = "RUNNING" | "SUCCEEDED" | "FAILED";

/** Response model shared by JSON import and CSV audit use cases. */
export interface ImportReport {
  readonly sourceId: string;
  readonly status: ImportStatus;
  readonly startedAt: Date;
  readonly finishedAt: Date | null;
  readonly read: number;
  readonly valid: number;
  readonly rejectedRows: number;
  readonly duplicates: number;
  readonly unique: number;
  readonly inserted: number;
  readonly updated: number;
  readonly unchanged: number;
  readonly rejected: readonly ValidationIssue[];
  readonly issuesByCode: Readonly<Record<string, number>>;
}
