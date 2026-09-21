const RELATIVE_BASE = 'https://relative.invalid';

/**
 * Drop the `agent` query param (e.g. `agent=firefly_app`) from a link. Activity
 * urls are configured for the native app webview; on the web the param would
 * flip the clicked page into agent mode. Relative links stay relative and
 * unparsable input is returned unchanged.
 */
export function stripAgentParam(link: string): string {
    if (!URL.canParse(link, RELATIVE_BASE)) return link;

    const url = new URL(link, RELATIVE_BASE);
    if (!url.searchParams.has('agent')) return link;

    url.searchParams.delete('agent');
    return url.origin === RELATIVE_BASE ? `${url.pathname}${url.search}${url.hash}` : url.toString();
}
