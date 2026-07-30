import { describe, expect, it } from "vitest";

import { DomainValidationError } from "./domain-validation-error";
import { ReviewsCount } from "./reviews-count";

describe("ReviewsCount", () => {
  it.each([0, 1, 1_000])("creates a review count for %s", (value) => {
    expect(ReviewsCount.create(value).value()).toBe(value);
  });

  it.each([-1, 1.5, Number.NaN])("rejects invalid value %s", (value) => {
    expect(() => ReviewsCount.create(value)).toThrow(DomainValidationError);
  });
});
