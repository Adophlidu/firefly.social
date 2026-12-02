export const HOME_SESSION_HINT_COOKIE = 'firefly_session_hint';
export const HOME_SESSION_HINT_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export type HomeSessionHint = '0' | '1';

/**
 * Pre-paint inline script for `apps/web/src/app/root-document.tsx`. It mirrors the cookie onto
 * `<html data-session="1">` so the CSS in globals.css can reveal the signed-in placeholders
 * before hydration. Keep the string deterministic: its CSP hash below must stay stable.
 */
export const HOME_SESSION_HINT_INIT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|;\\s*)${HOME_SESSION_HINT_COOKIE}=([^;]*)/);if(m&&m[1]==='1'){document.documentElement.dataset.session='1'}}catch(e){}})();`;

/**
 * sha256 of HOME_SESSION_HINT_INIT_SCRIPT, in the `script-src` source form.
 * `apps/web/src/proxy/handlers/cspHandler.ts` consumes it; the test in
 * `apps/web/tests/helpers/homeSessionHint.test.ts` recomputes it from the script.
 */
export const HOME_SESSION_HINT_INIT_SCRIPT_CSP_HASH = "'sha256-/Mgm+rlLELa00UjOmgD5Y39JWEQBpCSyIGqR+KAGOJw='";

export function parseHomeSessionHint(value: string | undefined): HomeSessionHint | undefined {
    return value === '0' || value === '1' ? value : undefined;
}

export function resolveHomeSessionHint(isReady: boolean, hasSession: boolean): HomeSessionHint | undefined {
    if (!isReady) return;
    return hasSession ? '1' : '0';
}

export function serializeHomeSessionHintCookie(value: HomeSessionHint, secure: boolean) {
    return `${HOME_SESSION_HINT_COOKIE}=${value}; Path=/; SameSite=Lax; Max-Age=${HOME_SESSION_HINT_MAX_AGE_SECONDS}${secure ? '; Secure' : ''}`;
}

export function writeHomeSessionHint(value: HomeSessionHint) {
    if (typeof document === 'undefined' || typeof location === 'undefined') return false;

    try {
        // This is only a non-authoritative routing hint. Browser privacy settings,
        // sandboxed documents, and opaque origins may reject cookie writes; that
        // must never interrupt the actual login or logout state transition.
        document.cookie = serializeHomeSessionHintCookie(value, location.protocol === 'https:');

        // HOME_SESSION_HINT_INIT_SCRIPT only runs once, before the first paint. An in-page login or
        // logout rewrites the cookie long after that, so mirror the new value onto the element the
        // CSS gate reads — otherwise globals.css keeps reserving (or hiding) the signed-in slots
        // for the previous session until the next full page load.
        if (value === '1') document.documentElement.dataset.session = '1';
        else delete document.documentElement.dataset.session;

        const storedValue = document.cookie
            .split(';')
            .map((part) => part.trim())
            .find((part) => part.startsWith(`${HOME_SESSION_HINT_COOKIE}=`))
            ?.slice(HOME_SESSION_HINT_COOKIE.length + 1);
        return storedValue === value;
    } catch {
        // Best effort only. The persisted session remains the source of truth.
        return false;
    }
}
