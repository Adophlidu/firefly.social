import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { Source } from '@dimensiondev/enums';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';

/** True when mounted inside a same-origin iframe (embedded via /firefly-hotpot-iframe). */
export function isEmbedded(): boolean {
    try {
        return window.self !== window.top;
    } catch {
        return true;
    }
}

/**
 * Ask the host to open its login flow when embedded; otherwise navigate to
 * firefly.social/login so the shared `firefly-state` session can be established.
 */
export function requestLogin(source?: string) {
    if (isEmbedded()) {
        void iframeBridgeProvider.request(IframeBridgeMethod.LOGIN, {
            source,
            forceOpen: true,
        });
        return;
    }
    const url = source
        ? `${SITE_URL_OFFICIAL}/login?source=${encodeURIComponent(source)}`
        : `${SITE_URL_OFFICIAL}/login`;
    window.location.assign(url);
}

/** Open the host login modal focused on X (Twitter) binding. */
export function requestTwitterLogin() {
    requestLogin(Source.Twitter);
}

/** Compose / tip-style flows wait on a person; default 3 min is too short. */
const INTERACTIVE_REQUEST_TIMEOUT_MS = 30 * 60 * 1000;

function composeSucceeded(result: Record<string, string | null> | void): boolean {
    if (!result || typeof result !== 'object') return false;
    return Object.values(result).some((id) => Boolean(id));
}

/**
 * Open Firefly Compose when embedded. For quote/reply, pass `type` + `tweetId` so the host
 * uses the bound X session against that status. Resolves `true` only when the host reports a
 * published post id — closing the modal without posting returns `false`. Outside an iframe,
 * opens `fallbackUrl` and returns `false` (success cannot be verified).
 */
export async function requestCompose(
    text: string,
    fallbackUrl: string,
    options?: { type?: 'compose' | 'quote' | 'reply'; tweetId?: string },
): Promise<boolean> {
    if (isEmbedded()) {
        try {
            // COMPOSE is request-only by default; await the host so dismiss ≠ success.
            const result = await iframeBridgeProvider.request(
                IframeBridgeMethod.COMPOSE,
                {
                    text,
                    type: options?.type,
                    tweetId: options?.tweetId,
                },
                { awaitResponse: true, timeoutMs: INTERACTIVE_REQUEST_TIMEOUT_MS },
            );
            return composeSucceeded(result);
        } catch {
            return false;
        }
    }
    window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    return false;
}

/**
 * Follow an X handle via the host's Twitter session when embedded. Returns `true` only when
 * the host confirms the follow. Outside an iframe, opens the intent URL and returns `false`
 * (success cannot be verified).
 */
export async function requestFollowTwitter(handle: string): Promise<boolean> {
    const cleaned = handle.replace(/^@/, '').trim();
    if (!cleaned) return false;

    if (isEmbedded()) {
        try {
            const result = await iframeBridgeProvider.request(IframeBridgeMethod.FOLLOW_TWITTER, {
                handle: cleaned,
            });
            return Boolean(result?.followed);
        } catch {
            return false;
        }
    }

    window.open(
        `https://x.com/intent/follow?screen_name=${encodeURIComponent(cleaned)}`,
        '_blank',
        'noopener,noreferrer',
    );
    return false;
}

/**
 * Like an X post via the host's Twitter session when embedded. Returns `true` only when the
 * host confirms the like. Outside an iframe, opens the intent URL and returns `false` (success
 * cannot be verified).
 */
export async function requestLikeTwitter(tweetId: string): Promise<boolean> {
    if (isEmbedded()) {
        try {
            const result = await iframeBridgeProvider.request(IframeBridgeMethod.LIKE_TWITTER, { tweetId });
            return Boolean(result?.liked);
        } catch {
            return false;
        }
    }

    window.open(`https://x.com/intent/like?tweet_id=${encodeURIComponent(tweetId)}`, '_blank', 'noopener,noreferrer');
    return false;
}
