import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { CsvSource } from "./csv-source";

describe("CsvSource", () => {
  it("decodes numeric and nullable CSV fields for downstream validation", async () => {
    const directory = path.join(os.tmpdir(), `company-csv-source-${process.pid}`);
    const file = path.join(directory, "review.csv");
    await mkdir(directory, { recursive: true });
    await writeFile(
      file,
      [
        "id,name,category,city,address,rating,reviews_count,site,phone",
        "c_000001,Name,Category,Москва,Address,4.5,10,,",
        "c_000002,Name,Category,Москва,Address,N/A,many,invalid,phone",
      ].join("\n"),
      "utf8",
    );

    const records = [];

    for await (const record of new CsvSource(file).records()) {
      records.push(record);
    }

    expect(records).toHaveLength(2);
    expect(records[0]?.payload).toMatchObject({
      rating: 4.5,
      reviews_count: 10,
      site: null,
      phone: null,
    });
    expect(records[1]?.payload).toMatchObject({
      rating: "N/A",
      reviews_count: "many",
    });
  });
});
