import { z } from "zod";

export const RawCompanySchema = z
  .object({
    id: z.string().regex(/^c_\d{6}$/),
    name: z.string(),
    category: z.string(),
    city: z.string(),
    address: z.string(),
    rating: z.number().finite().nullable(),
    reviews_count: z.number().int(),
    site: z.string().nullable(),
    phone: z.string().nullable(),
  })
  .strict();

export const PageEnvelopeSchema = z
  .object({
    page: z.number().int().positive(),
    per_page: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    items: z.array(z.unknown()),
  })
  .strict();
