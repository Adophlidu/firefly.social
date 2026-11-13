import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

/**
 * The host a link opens, resolved the way the browser resolves it (`//host`, `/\host`,
 * `user@host` and IDN all come out as the real ASCII host). Null when the link has no host.
 */
export function getLinkDestinationHost(href: string) {
    try {
        return new URL(href, SITE_URL_OFFICIAL).host || null;
    } catch {
        return null;
    }
}
