import { spawnSync } from "node:child_process";

const dockerExecutable = process.platform === "win32" ? "docker.exe" : "docker";
const psqlCommand =
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /workspace/db/schema.sql';

const result = spawnSync(
  dockerExecutable,
  ["compose", "exec", "-T", "postgres", "sh", "-c", psqlCommand],
  { stdio: "inherit" },
);

if (result.error) {
  throw result.error;
}

process.exitCode = result.status ?? 1;
