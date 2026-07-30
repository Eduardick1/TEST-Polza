import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { ImportReport } from "@/application/models/import-report";
import type { RejectedRecord } from "@/application/models/rejected-record";
import type { ReportWriter } from "@/application/ports/report-writer";

/** Per-run filesystem report adapter. */
export class FileReportWriter implements ReportWriter {
  private readonly rejectedRecords: RejectedRecord[] = [];

  constructor(
    private readonly outputDirectory: string,
    private readonly anomaliesPath = path.resolve("ANOMALIES.md"),
  ) {}

  async writeRejected(record: RejectedRecord): Promise<void> {
    this.rejectedRecords.push(record);
  }

  async writeReport(report: ImportReport): Promise<void> {
    await mkdir(this.outputDirectory, { recursive: true });
    await Promise.all([
      writeFile(
        path.join(this.outputDirectory, "report.json"),
        `${JSON.stringify(report, null, 2)}\n`,
        "utf8",
      ),
      writeFile(
        path.join(this.outputDirectory, "rejected.json"),
        `${JSON.stringify(this.rejectedRecords, null, 2)}\n`,
        "utf8",
      ),
    ]);
  }

  async writeAnomalies(report: ImportReport): Promise<void> {
    const issues = Object.entries(report.issuesByCode)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([code, count]) => `| \`${code}\` | ${count} |`)
      .join("\n");

    const content = `# Аномалии CSV-выгрузки

Файл сформирован карантинным пайплайном \`AuditCsvUseCase\`.

| Метрика | Значение |
| --- | ---: |
| Прочитано строк | ${report.read} |
| Валидных строк | ${report.valid} |
| Отклонено строк | ${report.rejectedRows} |
| Уникальных компаний | ${report.unique} |
| Добавлено | ${report.inserted} |
| Обновлено | ${report.updated} |
| Без изменений | ${report.unchanged} |

## Причины и предупреждения

| Машиночитаемый код | Количество |
| --- | ---: |
${issues || "| — | 0 |"}

Детали отклонённых строк записаны в \`${path
      .relative(process.cwd(), path.join(this.outputDirectory, "rejected.json"))
      .replaceAll("\\", "/")}\`.
`;

    await writeFile(this.anomaliesPath, content, "utf8");
  }
}
