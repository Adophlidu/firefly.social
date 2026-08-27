export const HOME_SESSION_HINT_COOKIE = 'firefly_session_hint';
export const HOME_SESSION_HINT_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export type HomeSessionHint = '0' | '1';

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
