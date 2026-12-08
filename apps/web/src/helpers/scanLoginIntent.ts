import { bom } from '@dimensiondev/utils/bom';
import { parseJson } from '@dimensiondev/utils/parseJson';

/**
 * `/redirect/login/scan/<session>/<otp>` carries everything needed to sign in, so a link built from
 * someone else's app login would sign the visitor in to that person's account. Before opening the
 * app, the browser remembers the session it created; the page asks first for any other one.
 *
 * localStorage, because the app may open the link in a new tab. The mark is not consumed on read:
 * the page can load twice for one login (the tab that opened the app, and the app's own link).
 */
const STORAGE_KEY = 'firefly:scan-login-intent';

export const SCAN_LOGIN_INTENT_TTL_MS = 10 * 60 * 1000;

interface ScanLoginIntent {
    session: string;
    startedAt: number;
}

export function rememberScanLoginIntent(session: string, now = Date.now()) {
    try {
        const intent: ScanLoginIntent = { session, startedAt: now };
        bom.localStorage?.setItem(STORAGE_KEY, JSON.stringify(intent));
    } catch {
        // Storage can be blocked; the page then asks the visitor.
    }
}

export function isScanLoginFromThisBrowser(session: string, now = Date.now()) {
    try {
        const raw = bom.localStorage?.getItem(STORAGE_KEY);
        const intent = raw ? parseJson<Partial<ScanLoginIntent>>(raw) : null;
        if (!intent || typeof intent.startedAt !== 'number' || intent.session !== session) return false;
        return now >= intent.startedAt && now - intent.startedAt <= SCAN_LOGIN_INTENT_TTL_MS;
    } catch {
        return false;
    }
}
