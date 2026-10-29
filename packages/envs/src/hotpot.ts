import { STATUS } from '@dimensiondev/enums';
import { z } from 'zod/v3';

const ExternalEnvSchema = z.object({
    // Mirrors apps/web's flag of the same name: enabled points the app at the dev backend. Any other
    // value (unset, empty, a typo) means prod, so a bad value never breaks the page at startup.
    NEXT_PUBLIC_FIREFLY_DEV_API: z.nativeEnum(STATUS).catch(STATUS.Disabled),
});

export const envs = {
    shared: {},
    internal: {} as Record<never, never>,
    // Next only inlines `NEXT_PUBLIC_*` reads that spell out `process.env.<NAME>`.
    external: ExternalEnvSchema.parse({
        NEXT_PUBLIC_FIREFLY_DEV_API: process.env.NEXT_PUBLIC_FIREFLY_DEV_API,
    }),
};
