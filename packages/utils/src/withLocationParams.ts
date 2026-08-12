import { parseUrl } from '#/parseUrl.js';

/**
 * Copies `paramKeys` from the current page's `location.href` onto
 * `urlOrPathname`, without overwriting params it already has. A relative
 * pathname is resolved against the current origin first. No-op on the
 * server or when none of `paramKeys` are present on the current URL.
 */
export function withLocationParams(urlOrPathname: string, paramKeys: string[]): string {
    if (typeof location === 'undefined') return urlOrPathname;

    const currentParams = new URL(location.href).searchParams;
    const keysToCopy = paramKeys.filter((key) => currentParams.has(key));
    if (!keysToCopy.length) return urlOrPathname;

    const target = parseUrl(urlOrPathname.startsWith('/') ? `${location.origin}${urlOrPathname}` : urlOrPathname);
    if (!target) return urlOrPathname;

    for (const key of keysToCopy) {
        if (!target.searchParams.has(key)) target.searchParams.set(key, currentParams.get(key)!);
    }

    return target.toString();
}
