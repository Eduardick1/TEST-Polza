import { readFile } from "node:fs/promises";
import path from "node:path";

import { parse } from "csv-parse/sync";

import type { RawRecord } from "@/application/models/raw-record";
import type { CompanySource } from "@/application/ports/company-source";

const expectedHeaders = [
  "id",
  "name",
  "category",
  "city",
  "address",
  "rating",
  "reviews_count",
  "site",
  "phone",
] as const;

type CsvRow = Record<(typeof expectedHeaders)[number], string>;

interface ParsedCsvRow {
  readonly record: CsvRow;
  readonly info: {
    readonly lines: number;
  };
}

/** Reads one CSV file and exposes decoded but still untrusted records. */
export class CsvSource implements CompanySource {
  private readonly absoluteFile: string;

  constructor(file: string) {
    this.absoluteFile = path.resolve(file);
  }

  sourceId(): string {
    return `csv:${this.absoluteFile}`;
  }

  async *records(): AsyncIterable<RawRecord> {
    const fileName = path.basename(this.absoluteFile);
    const content = await readFile(this.absoluteFile, "utf8");
    let rows: ParsedCsvRow[];

    try {
      rows = parse(content, {
        bom: true,
        columns: (headers: string[]) => validateHeaders(headers, fileName),
        info: true,
        relax_column_count: false,
        skip_empty_lines: true,
      }) as ParsedCsvRow[];
    } catch (error) {
      throw new Error(`Unexpected CSV structure in "${fileName}".`, { cause: error });
    }

    for (const [sourceOrder, { record, info }] of rows.entries()) {
      yield {
        sourceId: this.sourceId(),
        sourceRef: `${fileName}#line-${info.lines}`,
        sourceOrder,
        payload: decodeCsvRow(record),
      };
    }
  }
}

function validateHeaders(headers: string[], fileName: string): string[] {
  if (
    headers.length !== expectedHeaders.length ||
    headers.some((header, index) => header !== expectedHeaders[index])
  ) {
    throw new Error(`Unexpected headers in "${fileName}". Expected: ${expectedHeaders.join(",")}.`);
  }

  return headers;
}

function decodeCsvRow(row: CsvRow): Record<string, unknown> {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    city: row.city,
    address: row.address,
    rating: nullableNumber(row.rating),
    reviews_count: integerOrRaw(row.reviews_count),
    site: emptyStringToNull(row.site),
    phone: emptyStringToNull(row.phone),
  };
}

function nullableNumber(value: string): number | string | null {
  if (value === "") {
    return null;
  }

  return /^-?(?:\d+|\d+\.\d+)$/u.test(value) ? Number(value) : value;
}

function integerOrRaw(value: string): number | string {
  return /^-?\d+$/u.test(value) ? Number(value) : value;
}

function emptyStringToNull(value: string): string | null {
  return value === "" ? null : value;
}
