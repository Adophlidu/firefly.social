export function isPathnameForceRedirect(_pathname: string): boolean {
    // /following/posts used to force a signup redirect when signed out. It now
    // stays on-page with NotLoginFallback, so nothing force-redirects from here.
    return false;
}
