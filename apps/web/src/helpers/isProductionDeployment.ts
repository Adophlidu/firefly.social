import { VERCEL_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

/**
 * The live site. Preview and local dev keep `NEXT_PUBLIC_VERCEL_ENV` off `production`,
 * so developer-only UI stays available there. `NODE_ENV` is `production` for both.
 */
export function isProductionDeployment() {
    return envs.external.NEXT_PUBLIC_VERCEL_ENV === VERCEL_ENV.Production;
}
