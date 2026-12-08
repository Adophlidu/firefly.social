import { PageRoute } from '@dimensiondev/enums';

/** Campaigns with a route of their own instead of `/event/<slug>`. */
const STANDALONE_CAMPAIGN_PATHS: readonly string[] = [PageRoute.FireflyHotpot, PageRoute.FireflyIsBack];

/**
 * Campaign entry paths whose apps/web page is chrome around an iframe.
 * The embedded campaign app owns page_views, so the parent loads GA without its
 * automatic page_view (it would double-count the visit) but still sends its own
 * events. `/events` (the list) is not a shell and keeps the page_view.
 */
export function isEventIframeShellPath(pathname: string): boolean {
    return pathname === '/event' || pathname.startsWith('/event/') || STANDALONE_CAMPAIGN_PATHS.includes(pathname);
}
