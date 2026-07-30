import { describe, expect, it } from "vitest";

import { CompanyRequestMapper } from "./company-request-mapper";

describe("CompanyRequestMapper", () => {
  const mapper = new CompanyRequestMapper();

  it("accepts only supported sort parameters", () => {
    expect(
      mapper.fromSearchParams({
        sort: "reviewsCount",
        direction: "desc",
      }),
    ).toMatchObject({
      sort: "reviewsCount",
      direction: "desc",
    });
  });

  it("drops unknown sort parameters", () => {
    expect(
      mapper.fromSearchParams({
        sort: "name; DROP TABLE companies",
        direction: "sideways",
      }),
    ).toEqual({
      search: undefined,
      city: undefined,
      page: undefined,
      pageSize: undefined,
      sort: undefined,
      direction: undefined,
    });
  });
});
