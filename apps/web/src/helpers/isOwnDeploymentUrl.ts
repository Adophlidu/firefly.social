import { SITE_URL } from '@dimensiondev/envs/web';
import { parseUrl } from '@dimensiondev/utils/parseUrl';

/**
 * Whether the URL targets this deployment: the configured site origin or one
 * of the hosts Vercel assigns to the running deployment. The deployment
 * protection bypass secret is only valid for these hosts and must not be sent
 * anywhere else.
 */
export function isOwnDeploymentUrl(url: URL): boolean {
    const ownHosts = [
        parseUrl(SITE_URL, { autoFixProtocol: false })?.host,
        process.env.VERCEL_URL,
        process.env.VERCEL_BRANCH_URL,
        process.env.VERCEL_PROJECT_PRODUCTION_URL,
    ];
    const host = url.host.toLowerCase();
    return ownHosts.some((ownHost) => !!ownHost && ownHost.toLowerCase() === host);
}
