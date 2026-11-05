import { bom } from '@dimensiondev/utils/bom';
import { parseJson } from '@dimensiondev/utils/parseJson';

/**
 * The Telegram bot sends the visitor back to `/telegram/login?token=...`, and that URL is the
 * whole credential: the backend's bot link takes no state parameter, so nothing in the callback
 * says which browser asked for it. Without a check, a link built from someone else's token binds
 * their Telegram account to whoever opens it while signed in, and they can then sign in as that
 * person.
 *
 * Before leaving for Telegram the browser leaves this mark; the callback page consumes it and
 * only acts on its own when the mark is there and belongs to the same Firefly account. It lives
 * in localStorage because the bot's link opens in a new tab, which sessionStorage does not reach.
 */
const STORAGE_KEY = 'firefly:telegram-auth-intent';

/** How long after leaving for Telegram a callback still counts as the answer to that request. */
export const TELEGRAM_AUTH_INTENT_TTL_MS = 10 * 60 * 1000;

export interface TelegramAuthIntent {
    /** the Firefly account that asked to connect Telegram; null when a signed-out visitor asked to sign in */
    accountId: string | null;
    startedAt: number;
}

export type TelegramCallbackAction = 'proceed' | 'confirm' | 'reject';

export function rememberTelegramAuthIntent(accountId: string | null, now = Date.now()) {
    try {
        const intent: TelegramAuthIntent = { accountId, startedAt: now };
        bom.localStorage?.setItem(STORAGE_KEY, JSON.stringify(intent));
    } catch {
        // Storage can be blocked; the callback then asks the visitor instead of acting on its own.
    }
}

/** Reads the mark and removes it, so one request answers one callback. */
export function consumeTelegramAuthIntent(now = Date.now()): TelegramAuthIntent | null {
    try {
        const raw = bom.localStorage?.getItem(STORAGE_KEY);
        bom.localStorage?.removeItem(STORAGE_KEY);
        if (!raw) return null;

        const intent = parseJson<Partial<TelegramAuthIntent>>(raw);
        if (typeof intent?.startedAt !== 'number') return null;
        if (intent.accountId !== null && typeof intent.accountId !== 'string') return null;
        if (now < intent.startedAt || now - intent.startedAt > TELEGRAM_AUTH_INTENT_TTL_MS) return null;

        return { accountId: intent.accountId, startedAt: intent.startedAt };
    } catch {
        return null;
    }
}

/**
 * What the callback page may do with the token in its URL.
 *
 * - Signed in: the token would be bound to the current account, so the same account must have
 *   asked for it from this browser. Anything else is refused; there is no prompt, because a
 *   prompt on a link someone else sent is exactly what a victim would click through.
 * - Signed out: the token only signs the visitor in. A callback that answers a request from
 *   this browser goes ahead; one that does not (the link opened in another browser, or was
 *   sent by someone) needs the visitor to say so first.
 */
export function resolveTelegramCallbackAction(
    intent: TelegramAuthIntent | null,
    accountId: string | null,
): TelegramCallbackAction {
    if (accountId) return intent?.accountId === accountId ? 'proceed' : 'reject';
    return intent?.accountId === null ? 'proceed' : 'confirm';
}
