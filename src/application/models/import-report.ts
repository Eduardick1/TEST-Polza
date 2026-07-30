/** Lifecycle states of one import execution. */
export type ImportStatus = "RUNNING" | "SUCCEEDED" | "FAILED";

/** Type-only response model for import and audit use cases. */
export interface ImportReport {
  readonly sourceId: string;
  readonly status: ImportStatus;
  readonly startedAt: Date;
  readonly finishedAt: Date | null;
  readonly readRows: number;
  readonly validRows: number;
  readonly rejectedRows: number;
  readonly duplicateRows: number;
  readonly uniqueRows: number;
  readonly inserted: number;
  readonly updated: number;
  readonly unchanged: number;
  readonly issuesByCode: Readonly<Record<string, number>>;
}
