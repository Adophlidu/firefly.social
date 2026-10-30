import { resolveFireflyApiRoot } from '@dimensiondev/auth';
import { envs } from '@dimensiondev/envs/wallet';

/**
 * The Firefly API apps/web on this origin talks to, read per request. The wallet's own
 * `NEXT_PUBLIC_FIREFLY_ROOT_URL` only applies until apps/web has published one (the wallet opened
 * on its own) and on the server.
 */
export function getFireflyRootUrl(): string {
    return resolveFireflyApiRoot(envs.external.NEXT_PUBLIC_FIREFLY_ROOT_URL);
}
