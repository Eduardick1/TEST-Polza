/** Untrusted source record with deterministic provenance metadata. */
export interface RawRecord {
  readonly sourceId: string;
  readonly sourceRef: string;
  readonly sourceOrder: number;
  readonly payload: Readonly<Record<string, unknown>>;
}
