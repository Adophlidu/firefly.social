import { z } from 'zod/v3';

export const Pageable = z.object({
    // Twitter API doesn't tolerate empty string
    cursor: z
        .string()
        .optional()
        .transform((v) => v || undefined),
    limit: z.coerce
        .number()
        .default(25)
        .refine((value) => {
            if (value) z.coerce.number().int().min(1).parse(value);
            return true;
        }),
});

export const SearchPageable = Pageable.extend({
    query: z.string().min(1),
});
