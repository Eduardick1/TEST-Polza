import { describe, expect, it } from "vitest";

import { DomainValidationError } from "./domain-validation-error";
import { Rating } from "./rating";

describe("Rating", () => {
  it.each([0, 2.5, 5])("creates a rating for %s", (value) => {
    expect(Rating.create(value).value()).toBe(value);
  });

  it.each([-0.1, 5.1, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects invalid value %s",
    (value) => {
      expect(() => Rating.create(value)).toThrow(DomainValidationError);
    },
  );
});
