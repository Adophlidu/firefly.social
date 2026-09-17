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

/**
 * Open Firefly Compose when embedded. For quote/reply, pass `type` + `tweetId` so the host
 * uses the bound X session against that status. Outside an iframe, opens `fallbackUrl`.
 */
export function requestCompose(
    text: string,
    fallbackUrl: string,
    options?: { type?: 'compose' | 'quote' | 'reply'; tweetId?: string },
) {
    if (isEmbedded()) {
        void iframeBridgeProvider.request(IframeBridgeMethod.COMPOSE, {
            text,
            type: options?.type,
            tweetId: options?.tweetId,
        });
        return;
    }
    window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
}

/** Follow an X handle via the host's Twitter session when embedded; otherwise open the intent URL. */
export async function requestFollowTwitter(handle: string) {
    const cleaned = handle.replace(/^@/, '').trim();
    if (!cleaned) return false;

    if (isEmbedded()) {
        const result = await iframeBridgeProvider.request(IframeBridgeMethod.FOLLOW_TWITTER, {
            handle: cleaned,
        });
        return Boolean(result?.followed);
    }

    window.open(
        `https://x.com/intent/follow?screen_name=${encodeURIComponent(cleaned)}`,
        '_blank',
        'noopener,noreferrer',
    );
    return true;
}
