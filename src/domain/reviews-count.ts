import { DomainValidationError } from "./domain-validation-error";

/** Immutable non-negative integer review count. */
export class ReviewsCount {
  private constructor(private readonly count: number) {}

  static create(value: number): ReviewsCount {
    if (!Number.isInteger(value) || value < 0) {
      throw new DomainValidationError(
        "REVIEWS_COUNT_INVALID",
        "reviews_count",
        value,
        "Reviews count must be a non-negative integer.",
      );
    }

    return new ReviewsCount(value);
  }

  value(): number {
    return this.count;
  }
}
