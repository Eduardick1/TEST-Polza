import type { Pool, PoolClient } from "pg";

import type { CompanySearchResult, CompanySearchSpec } from "@/application/models/company-search";
import type { UpsertResult, UpsertStatus } from "@/application/models/upsert-result";
import type { CompanyRepository } from "@/application/ports/company-repository";
import { Company } from "@/domain/company";

interface CompanyRow {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly city: string;
  readonly address: string | null;
  readonly rating: string | null;
  readonly reviews_count: number;
  readonly site: string | null;
  readonly phone: string | null;
}

interface UpsertResultRow {
  readonly company_id: string;
  readonly status: UpsertStatus;
}

const SEARCH_ROWS_SQL = `
  SELECT id, name, category, city, address, rating, reviews_count, site, phone
  FROM companies
  WHERE name ILIKE '%' || $1 || '%' ESCAPE '\\'
    AND ($2::text IS NULL OR city = $2)
  ORDER BY
    CASE WHEN $5::text = 'name' AND $6::text = 'asc' THEN name END ASC,
    CASE WHEN $5::text = 'name' AND $6::text = 'desc' THEN name END DESC,
    CASE WHEN $5::text = 'category' AND $6::text = 'asc' THEN category END ASC,
    CASE WHEN $5::text = 'category' AND $6::text = 'desc' THEN category END DESC,
    CASE WHEN $5::text = 'city' AND $6::text = 'asc' THEN city END ASC,
    CASE WHEN $5::text = 'city' AND $6::text = 'desc' THEN city END DESC,
    CASE WHEN $5::text = 'rating' AND $6::text = 'asc' THEN rating END ASC NULLS LAST,
    CASE WHEN $5::text = 'rating' AND $6::text = 'desc' THEN rating END DESC NULLS LAST,
    CASE WHEN $5::text = 'reviewsCount' AND $6::text = 'asc' THEN reviews_count END ASC,
    CASE WHEN $5::text = 'reviewsCount' AND $6::text = 'desc' THEN reviews_count END DESC,
    name ASC,
    id ASC
  LIMIT $3 OFFSET $4
`;

const SEARCH_TOTAL_SQL = `
  SELECT count(*)::int AS total
  FROM companies
  WHERE name ILIKE '%' || $1 || '%' ESCAPE '\\'
    AND ($2::text IS NULL OR city = $2)
`;

const SEARCH_CITIES_SQL = "SELECT DISTINCT city FROM companies ORDER BY city";

/** PostgreSQL implementation of the company persistence/search port. */
export class PgCompanyRepository implements CompanyRepository {
  constructor(private readonly database: Pool) {}

  async upsertMany(
    companies: readonly Company[],
    batchSize = 500,
  ): Promise<readonly UpsertResult[]> {
    if (!Number.isInteger(batchSize) || batchSize <= 0) {
      throw new Error("batchSize must be a positive integer.");
    }

    if (companies.length === 0) {
      return [];
    }

    const client = await this.database.connect();

    try {
      await client.query("BEGIN");
      const results: UpsertResult[] = [];

      for (let offset = 0; offset < companies.length; offset += batchSize) {
        const batch = companies.slice(offset, offset + batchSize);
        results.push(...(await upsertBatch(client, batch)));
      }

      await client.query("COMMIT");
      return results;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async search(spec: CompanySearchSpec): Promise<CompanySearchResult> {
    const escapedSearch = escapeLikePattern(spec.search ?? "");
    const filterParameters = [escapedSearch, spec.canonicalCity];
    const rowsParameters = [
      ...filterParameters,
      spec.limit,
      spec.offset,
      spec.sort,
      spec.direction,
    ];

    const [rowsResult, totalResult, citiesResult] = await Promise.all([
      this.database.query<CompanyRow>(SEARCH_ROWS_SQL, rowsParameters),
      this.database.query<{ readonly total: number }>(SEARCH_TOTAL_SQL, filterParameters),
      this.database.query<{ readonly city: string }>(SEARCH_CITIES_SQL),
    ]);

    return {
      items: rowsResult.rows.map(toCompany),
      total: totalResult.rows[0]?.total ?? 0,
      cities: citiesResult.rows.map(({ city }) => city),
    };
  }
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/gu, "\\$&");
}

async function upsertBatch(
  client: PoolClient,
  companies: readonly Company[],
): Promise<readonly UpsertResult[]> {
  const values: unknown[] = [];
  const rows = companies.map((company, index) => {
    const first = index * 10;
    values.push(
      company.id,
      company.name,
      company.category,
      company.city,
      company.address,
      company.rating?.value() ?? null,
      company.reviewsCount.value(),
      company.site?.toString() ?? null,
      company.phone,
      index,
    );

    return `(
      $${first + 1}::text,
      $${first + 2}::text,
      $${first + 3}::text,
      $${first + 4}::text,
      $${first + 5}::text,
      $${first + 6}::numeric,
      $${first + 7}::integer,
      $${first + 8}::text,
      $${first + 9}::text,
      $${first + 10}::integer
    )`;
  });

  const result = await client.query<UpsertResultRow>(
    `
      WITH input (
        id, name, category, city, address, rating, reviews_count, site, phone, ordinal
      ) AS (
        VALUES ${rows.join(",")}
      ),
      existing AS MATERIALIZED (
        SELECT companies.id
        FROM companies
        INNER JOIN input USING (id)
      ),
      upserted AS (
        INSERT INTO companies (
          id, name, category, city, address, rating, reviews_count, site, phone
        )
        SELECT id, name, category, city, address, rating, reviews_count, site, phone
        FROM input
        ORDER BY ordinal
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          city = EXCLUDED.city,
          address = EXCLUDED.address,
          rating = EXCLUDED.rating,
          reviews_count = EXCLUDED.reviews_count,
          site = EXCLUDED.site,
          phone = EXCLUDED.phone,
          updated_at = now()
        WHERE (
          companies.name,
          companies.category,
          companies.city,
          companies.address,
          companies.rating,
          companies.reviews_count,
          companies.site,
          companies.phone
        ) IS DISTINCT FROM (
          EXCLUDED.name,
          EXCLUDED.category,
          EXCLUDED.city,
          EXCLUDED.address,
          EXCLUDED.rating,
          EXCLUDED.reviews_count,
          EXCLUDED.site,
          EXCLUDED.phone
        )
        RETURNING id
      )
      SELECT
        input.id AS company_id,
        CASE
          WHEN existing.id IS NULL THEN 'INSERTED'
          WHEN upserted.id IS NULL THEN 'UNCHANGED'
          ELSE 'UPDATED'
        END AS status
      FROM input
      LEFT JOIN existing USING (id)
      LEFT JOIN upserted USING (id)
      ORDER BY input.ordinal
    `,
    values,
  );

  return result.rows.map((row) => ({
    companyId: row.company_id,
    status: row.status,
  }));
}

function toCompany(row: CompanyRow): Company {
  if (row.address === null) {
    throw new Error(`Company "${row.id}" violates the non-null domain address invariant.`);
  }

  return Company.create({
    id: row.id,
    name: row.name,
    category: row.category,
    city: row.city,
    address: row.address,
    rating: row.rating === null ? null : Number(row.rating),
    reviewsCount: row.reviews_count,
    site: row.site,
    phone: row.phone,
  });
}
