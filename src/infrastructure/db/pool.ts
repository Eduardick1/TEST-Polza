import { Pool } from "pg";
import { z } from "zod";

const postgresUrlSchema = z
  .string()
  .min(1, "DATABASE_URL is required")
  .refine(
    (value) => {
      try {
        const protocol = new URL(value).protocol;
        return protocol === "postgres:" || protocol === "postgresql:";
      } catch {
        return false;
      }
    },
    { message: "DATABASE_URL must be a valid PostgreSQL URL" },
  );

const environmentSchema = z.object({
  DATABASE_URL: postgresUrlSchema,
});

const environmentResult = environmentSchema.safeParse(process.env);

if (!environmentResult.success) {
  const details = environmentResult.error.issues
    .map((issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`)
    .join("; ");

  throw new Error(`Invalid database environment: ${details}`);
}

/**
 * The sole pg.Pool instance and creation point for the application.
 *
 * Import this instance from infrastructure adapters instead of creating pools
 * elsewhere. Its connection configuration comes exclusively from process.env.
 */
export const pool = new Pool({
  connectionString: environmentResult.data.DATABASE_URL,
});
