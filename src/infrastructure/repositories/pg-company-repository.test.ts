import type { Pool } from "pg";
import { describe, expect, it, vi } from "vitest";

import { PgCompanyRepository, escapeLikePattern } from "./pg-company-repository";

describe("PgCompanyRepository search", () => {
  it("escapes LIKE metacharacters", () => {
    expect(escapeLikePattern("50%_\\")).toBe("50\\%\\_\\\\");
  });

  it("keeps hostile input out of SQL text and passes it only as a parameter", async () => {
    const hostile = `%' OR 1=1; DROP TABLE companies; --_\\`;
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ total: 0 }] })
      .mockResolvedValueOnce({ rows: [] });
    const repository = new PgCompanyRepository({ query } as unknown as Pool);

    await repository.search({
      search: hostile,
      canonicalCity: "Москва",
      limit: 25,
      offset: 0,
    });

    for (const [sql] of query.mock.calls) {
      expect(sql).not.toContain(hostile);
    }

    expect(query.mock.calls[0]?.[1]).toEqual([escapeLikePattern(hostile), "Москва", 25, 0]);
  });
});
