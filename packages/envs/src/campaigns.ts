import { VERCEL_ENV } from '@dimensiondev/enums';
import { z } from 'zod/v3';

const ExternalEnvSchema = z.object({
    // Local dev only: forces one backend. Deployed pages pick theirs from the hostname.
    NEXT_PUBLIC_API_URL: z.string().catch(''),
    NEXT_PUBLIC_VERCEL_ENV: z.nativeEnum(VERCEL_ENV).catch(VERCEL_ENV.Development),
    // Any value other than 'disabled' enables telemetry; GA id is empty when unset.
    NEXT_PUBLIC_TELEMETRY: z.string().catch(''),
    NEXT_PUBLIC_GA_ID: z.string().catch(''),
});

// Shared by every campaign in apps/campaigns. Keep fields optional: a missing key of one campaign
// must not break the build of the others.
const InternalEnvSchema = z.object({
    /** Forwards browser exception beacons to the exception tracker (route handler). */
    FIREFLY_EXCEPTION_TRACKER_API_KEY: z.string().optional(),
    /** cs2: PandaScore token for the bracket route; without it the route serves an all-TBD bracket. */
    PANDASCORE_API_KEY: z.string().optional(),
    /** cs2: pins the PandaScore serie when the name lookup picks the wrong one. */
    PANDASCORE_CS2_SERIE_ID: z.string().optional(),
});

export const envs = {
    shared: {},
    // Server-only, same `window` gate as web.ts (see its comment for why not `'browser' in process`).
    internal: (typeof window === 'undefined' && !process.env.VITEST
        ? InternalEnvSchema.parse(process.env)
        : {}) as z.infer<typeof InternalEnvSchema>,
    // Next only inlines `NEXT_PUBLIC_*` reads that spell out `process.env.<NAME>`.
    external: ExternalEnvSchema.parse({
        NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
        NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,
        NEXT_PUBLIC_TELEMETRY: process.env.NEXT_PUBLIC_TELEMETRY,
        NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID,
    }),
};
