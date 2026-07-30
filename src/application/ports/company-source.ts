import type { RawRecord } from "@/application/models/raw-record";

/**
 * Input port for deterministic streams of untrusted company records.
 *
 * JSON pages, CSV files and a future HTTP source must implement this contract
 * without changing application or domain code.
 */
export interface CompanySource {
  /** Returns a stable identifier used in reports and provenance metadata. */
  sourceId(): string;

  /** Streams records in deterministic source order. */
  records(): AsyncIterable<RawRecord>;
}
