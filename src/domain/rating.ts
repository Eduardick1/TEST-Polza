import { DomainValidationError } from "./domain-validation-error";

/** Immutable company rating in the inclusive range 0..5. */
export class Rating {
  private constructor(private readonly rating: number) {}

  static create(value: number): Rating {
    if (!Number.isFinite(value) || value < 0 || value > 5) {
      throw new DomainValidationError(
        "RATING_OUT_OF_RANGE",
        "rating",
        value,
        "Rating must be a finite number between 0 and 5.",
      );
    }

    return new Rating(value);
  }

  value(): number {
    return this.rating;
  }
}
