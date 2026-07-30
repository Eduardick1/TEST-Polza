import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import type { RawRecord } from "@/application/models/raw-record";
import type { CompanySource } from "@/application/ports/company-source";
import { PageEnvelopeSchema } from "@/interface-adapters/schemas";

/** Reads page_NNN.json files in deterministic lexical order. */
export class JsonPagesSource implements CompanySource {
  private readonly absoluteDirectory: string;

  constructor(directory: string) {
    this.absoluteDirectory = path.resolve(directory);
  }

  sourceId(): string {
    return `json:${this.absoluteDirectory}`;
  }

  async *records(): AsyncIterable<RawRecord> {
    const entries = await readdir(this.absoluteDirectory, { withFileTypes: true });
    const fileNames = entries
      .filter((entry) => entry.isFile() && /^page_\d{3}\.json$/.test(entry.name))
      .map((entry) => entry.name)
      .sort((left, right) => left.localeCompare(right, "en"));

    if (fileNames.length === 0) {
      throw new Error(`No page_NNN.json files found in "${this.absoluteDirectory}".`);
    }

    let sourceOrder = 0;

    for (const fileName of fileNames) {
      const filePath = path.join(this.absoluteDirectory, fileName);
      const page = await parsePage(filePath, fileName);

      for (const [itemIndex, payload] of page.items.entries()) {
        yield {
          sourceId: this.sourceId(),
          sourceRef: `${fileName}#item-${itemIndex + 1}`,
          sourceOrder,
          payload,
        };
        sourceOrder += 1;
      }
    }
  }
}

async function parsePage(filePath: string, fileName: string) {
  let payload: unknown;

  try {
    payload = JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    throw new Error(`Invalid JSON in "${fileName}".`, { cause: error });
  }

  const result = PageEnvelopeSchema.safeParse(payload);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "$page"}: ${issue.message}`)
      .join("; ");

    throw new Error(`Unexpected page structure in "${fileName}": ${details}`);
  }

  return result.data;
}
