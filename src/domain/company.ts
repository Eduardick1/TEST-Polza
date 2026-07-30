/**
 * Type-only scaffold for the Company entity and its value objects.
 *
 * Runtime constructors and invariant enforcement are intentionally deferred to
 * the domain implementation step.
 */
export interface Rating {
  readonly value: number;
}

/** Type-only scaffold for the ReviewsCount value object. */
export interface ReviewsCount {
  readonly value: number;
}

/** Type-only scaffold for the Company entity defined by the architecture SSOT. */
export interface Company {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly city: string;
  readonly address: string;
  readonly rating: Rating | null;
  readonly reviewsCount: ReviewsCount;
  readonly site: URL | null;
  readonly phone: string | null;
}
