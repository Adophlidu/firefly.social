import { resolveFireflyApiRoot } from '@dimensiondev/auth';
import { FIREFLY_ROOT_URL, FIREFLY_ROOT_URL_DEV } from '@dimensiondev/constants/static';
import { VERCEL_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/dm';

/**
 * Used until apps/web has published its API on this origin (dm opened on its own). Production
 * apps/web embeds the production dm build; every other web deployment embeds a preview build and
 * talks to api-dev.
 */
const BUILD_FIREFLY_ROOT_URL =
    envs.external.NEXT_PUBLIC_VERCEL_ENV === VERCEL_ENV.Production ? FIREFLY_ROOT_URL : FIREFLY_ROOT_URL_DEV;

/** The Firefly API apps/web on this origin talks to; read per request. */
export function getFireflyRootUrl(): string {
    return resolveFireflyApiRoot(BUILD_FIREFLY_ROOT_URL);
}
