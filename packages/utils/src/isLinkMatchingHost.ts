import { bom } from '#/bom.js';
import { parseUrl } from '#/parseUrl.js';

/**
 * Determines whether the provided link matches the specified host.
 * @param link - The URL to be checked.
 * @param host - The host to compare against.
 * @param strict - If true, performs a strict host match; otherwise, checks for a partial match.
 * @returns True if the link matches the host criteria; otherwise, false.
 */
export function isLinkMatchingHost(link: string, host: string, strict = true) {
    const parsedURL = parseUrl(link);
    if (!parsedURL) return false;
    if (!['https:', 'http:'].includes(parsedURL.protocol)) return false;
    return strict ? parsedURL.host === host : parsedURL.host.endsWith(host);
}

/**
 * Checks if the given link is a self-reference based on the current location's host.
 */
export function isSelfReference(link: string) {
    return bom.location ? isLinkMatchingHost(link, bom.location.host) : false;
}
