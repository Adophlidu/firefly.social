import { STATUS, VERCEL_ENV } from '@dimensiondev/enums';
import { z } from 'zod';

// apps/dm is a browser-only Vite bundle with no server runtime, so `process.env` does not
// exist at module scope the way it does for the Next-based web entry. Read from
// import.meta.env instead — the same approach as ./wallet.
function getEnvValue(key: string): string | undefined {
    const viteEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
    return viteEnv?.[key];
}

const ExternalEnvSchema = z.object({
    NEXT_PUBLIC_VERCEL_ENV: z.nativeEnum(VERCEL_ENV).default(VERCEL_ENV.Development),
    NEXT_PUBLIC_BASE_PATH: z.string().default('/dm-iframe'),
    NEXT_PUBLIC_SITE_URL: z.string().default('https://firefly.social'),
    // Mirrors apps/web's flag of the same name: the DM conversation menu hides its "Send a tip"
    // entry when tips are off, so the entry never opens a host modal that would refuse it.
    NEXT_PUBLIC_TIPS: z.nativeEnum(STATUS).default(STATUS.Enabled),
});

export const envs = {
    shared: {},
    internal: {} as Record<never, never>,
    external: ExternalEnvSchema.parse({
        NEXT_PUBLIC_VERCEL_ENV: getEnvValue('NEXT_PUBLIC_VERCEL_ENV'),
        NEXT_PUBLIC_BASE_PATH: getEnvValue('NEXT_PUBLIC_BASE_PATH') ?? '/dm-iframe',
        NEXT_PUBLIC_SITE_URL: getEnvValue('NEXT_PUBLIC_SITE_URL'),
        NEXT_PUBLIC_TIPS: getEnvValue('NEXT_PUBLIC_TIPS'),
    }),
};

export const APP_BASE_PATH = envs.external.NEXT_PUBLIC_BASE_PATH.replace(/\/$/, '');
