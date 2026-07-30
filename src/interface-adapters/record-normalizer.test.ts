import { describe, expect, it } from "vitest";

import { RecordNormalizer } from "./record-normalizer";

describe("RecordNormalizer", () => {
  it("normalizes strings and converts empty optional values to null", () => {
    const result = new RecordNormalizer().normalize({
      id: "c_000001",
      name: "  ООО   Ромашка  ",
      category: "  Услуги ",
      city: " Санкт   Петербург ",
      address: "  ул.   Мира, 1 ",
      rating: 4.5,
      reviewsCount: 10,
      site: "   ",
      phone: "  +7  900  000-00-00 ",
    });

    expect(result.company).not.toBeNull();
    expect(result.company?.name).toBe("ООО Ромашка");
    expect(result.company?.category).toBe("Услуги");
    expect(result.company?.city).toBe("Санкт-Петербург");
    expect(result.company?.address).toBe("ул. Мира, 1");
    expect(result.company?.site).toBeNull();
    expect(result.company?.phone).toBe("+7 900 000-00-00");
    expect(result.issues).toEqual([]);
  });

  it("returns a machine-readable issue for invalid domain data", () => {
    const result = new RecordNormalizer().normalize({
      id: "c_000001",
      name: "Company",
      category: "Category",
      city: "Москва",
      address: "Address",
      rating: 6,
      reviewsCount: 0,
      site: null,
      phone: null,
    });

    expect(result.company).toBeNull();
    expect(result.issues).toContainEqual({
      severity: "ERROR",
      code: "RATING_OUT_OF_RANGE",
      field: "rating",
      rawValue: 6,
    });
  });
});
