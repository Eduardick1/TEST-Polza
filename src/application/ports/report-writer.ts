import type { ImportReport } from "@/application/models/import-report";
import type { RejectedRecord } from "@/application/models/rejected-record";

/**
 * Output port for quarantine records and machine- or human-readable reports.
 *
 * File formats and output locations belong to infrastructure implementations.
 */
export interface ReportWriter {
  /** Persists one rejected raw record together with every validation issue. */
  writeRejected(record: RejectedRecord): Promise<void>;

  /** Persists the final import report. */
  writeReport(report: ImportReport): Promise<void>;

  /** Produces the audit-oriented ANOMALIES.md representation. */
  writeAnomalies(report: ImportReport): Promise<void>;
}
