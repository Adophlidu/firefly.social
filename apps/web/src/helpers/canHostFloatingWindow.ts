import { WHITEBOARD_ROUTES } from '@dimensiondev/constants/static';
import { Agent, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';

/** The floating dock windows are a desktop affordance; narrower viewports get the full page instead. */
export const FLOATING_WINDOW_MEDIA_QUERY = '(min-width: 619px)';

/**
 * Whether this page can host a floating dock window (DM, Firefly AI) at all.
 *
 * The windows embed apps that ask the host for logins, toasts and more over the iframe bridge — and
 * the bridge's host end (`components/IframeBridge.ts`) is only mounted under the conditions
 * mirrored here (see app/layout-body.tsx). Where it is absent those requests would post into a
 * void, so the window must not open at all.
 */
export function canHostFloatingWindow(): boolean {
    if (envs.external.NEXT_PUBLIC_IFRAME_BRIDGE !== STATUS.Enabled) return false;

    // Same resolution as AgentProvider: the native app's webview launches with ?agent, and /frame
    // is treated as the app regardless.
    const pathname = stripLocalePathname(window.location.pathname);
    if (new URLSearchParams(window.location.search).get('agent') === Agent.FireflyApp) return false;
    if (pathname.startsWith('/frame')) return false;

    return !WHITEBOARD_ROUTES.some((route) => isRoutePathname(pathname, route));
}
