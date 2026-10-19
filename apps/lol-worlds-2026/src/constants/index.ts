import { VERCEL_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/lol-worlds-2026';

export const DOWNLOAD_APP_URL = 'https://5euxu.app.link/PHvNiyVemIb';

export const FIREFLY_API_URL =
    envs.external.NEXT_PUBLIC_API_URL ||
    (envs.external.NEXT_PUBLIC_VERCEL_ENV === VERCEL_ENV.Production
        ? 'https://api.firefly.land'
        : 'https://api-dev.firefly.land');

export * from '#/constants/firefly.js';
export * from '#/constants/lolConfig.js';
