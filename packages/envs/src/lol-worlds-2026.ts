import { VERCEL_ENV } from '@dimensiondev/enums';
import { z } from 'zod';

const ExternalEnvSchema = z.object({
    // Raw values only; the app (src/constants) derives the API base from VERCEL_ENV.
    NEXT_PUBLIC_API_URL: z.string().catch(''),
    NEXT_PUBLIC_VERCEL_ENV: z.nativeEnum(VERCEL_ENV).catch(VERCEL_ENV.Development),
    // '' means unset. POINTS_MOCK and MARKETS_MOCK default to on outside production
    // when unset (see src/constants/lolConfig.ts and src/services/markets/sportsList.ts);
    // '1' forces mocks on, '0' forces them off.
    NEXT_PUBLIC_POINTS_MOCK: z.string().catch(''),
    NEXT_PUBLIC_MARKETS_MOCK: z.string().catch(''),
    // Any value other than 'disabled' enables telemetry; GA id is empty when unset.
    NEXT_PUBLIC_TELEMETRY: z.string().catch(''),
    NEXT_PUBLIC_GA_ID: z.string().catch(''),
});

export const envs = {
    shared: {},
    internal: {} as Record<never, never>,
    // Next only inlines `NEXT_PUBLIC_*` reads that spell out `process.env.<NAME>`.
    external: ExternalEnvSchema.parse({
        NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
        NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,
        NEXT_PUBLIC_POINTS_MOCK: process.env.NEXT_PUBLIC_POINTS_MOCK,
        NEXT_PUBLIC_MARKETS_MOCK: process.env.NEXT_PUBLIC_MARKETS_MOCK,
        NEXT_PUBLIC_TELEMETRY: process.env.NEXT_PUBLIC_TELEMETRY,
        NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID,
    }),
};
