import { SITE_URL } from '@dimensiondev/envs/web';
import { parseUrl } from '@dimensiondev/utils/parseUrl';

export type AnnouncementLink = { kind: 'internal'; path: string } | { kind: 'external'; url: string };

const FIREFLY_SITE_HOSTS = ['firefly.social', 'www.firefly.social'];

/**
 * Where a notification's `link_url` should open: Firefly site links (the
 * production host or this deployment's host) navigate inside the app, any
 * other http(s) URL opens in a new tab, and anything else is not a link.
 */
export function resolveAnnouncementLink(linkUrl: string | undefined): AnnouncementLink | null {
    if (!linkUrl) return null;
    const url = parseUrl(linkUrl, { autoFixProtocol: false });
    if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) return null;

    const siteHost = parseUrl(SITE_URL, { autoFixProtocol: false })?.host.toLowerCase();
    const host = url.host.toLowerCase();
    if (FIREFLY_SITE_HOSTS.includes(host) || host === siteHost) {
        return { kind: 'internal', path: `${url.pathname}${url.search}${url.hash}` };
    }
    return { kind: 'external', url: url.href };
}
