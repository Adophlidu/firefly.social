/**
 * Campaign entry paths whose apps/web page is chrome around an iframe.
 * The embedded campaign app owns page_views; loading GA on the parent too
 * double-counts the same visit on the web GA property. `/events` (the list) is not
 * a shell and stays tracked.
 */
export function isEventIframeShellPath(pathname: string): boolean {
    return pathname === '/event' || pathname.startsWith('/event/');
}
