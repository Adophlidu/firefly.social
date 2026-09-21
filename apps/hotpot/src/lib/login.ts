import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { PageRoute, Source, SourceInURL } from '@dimensiondev/enums';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { type Mention, nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { timeout } from '@dimensiondev/utils/timeout';

import { fireflyAuthClient } from '#/lib/auth.js';
import { formatAndroidMentions } from '#/lib/mentions.js';

/** True when mounted inside a same-origin iframe (embedded via /firefly-hotpot-iframe). */
function isEmbedded(): boolean {
    try {
        return window.self !== window.top;
    } catch {
        return true;
    }
}

/**
 * True when this page is the top-level page of the Firefly app WebView (Android / iOS). An
 * iframe inside that WebView still talks to the web host through the iframe bridge.
 */
function isNative(): boolean {
    return !isEmbedded() && nativeBridgeProvider.supported;
}

function isAndroid(): boolean {
    return /android/i.test(navigator.userAgent);
}

/** True when a host (web iframe or native app) can run X actions for the user. */
export function hasBridgeHost(): boolean {
    return isEmbedded() || isNative();
}

/** Cheap host reads (capability probe, login state). */
const HOST_PROBE_TIMEOUT_MS = 3 * 1000;

/** Native actions that hit the X API. iOS never answers `followTwitterUser` without an X session. */
const NATIVE_ACTION_TIMEOUT_MS = 15 * 1000;

let nativeMethods: Promise<SupportedMethod[]> | undefined;

/** The host's method list, cached. Failures are not cached so a later call can retry. */
function getNativeMethods(): Promise<SupportedMethod[]> {
    nativeMethods ??= timeout(
        nativeBridgeProvider.request(SupportedMethod.GET_SUPPORTED_METHODS, {}),
        HOST_PROBE_TIMEOUT_MS,
    ).catch(() => {
        nativeMethods = undefined;
        return [];
    });
    return nativeMethods;
}

/**
 * Whether the host has a usable X session: the Firefly app's X login, or the web host's X profile
 * when embedded. Resolves `null` when that cannot be told: neither host, an app build without
 * `isPlatformLogin`, or the host did not answer.
 */
export async function isTwitterLoggedIn(): Promise<boolean | null> {
    console.info('[hotpot-probe] isTwitterLoggedIn', {
        embedded: isEmbedded(),
        native: isNative(),
        origin: window.location.origin,
    });
    if (isEmbedded()) return readEmbeddedTwitterLogin();
    if (!isNative()) return null;

    try {
        // One budget for probe + read: the data refresh waits on this, so a silent host must not stall it.
        return await timeout(readNativeTwitterLogin(), HOST_PROBE_TIMEOUT_MS);
    } catch {
        return null;
    }
}

async function readEmbeddedTwitterLogin(): Promise<boolean | null> {
    try {
        // No short timeout: the web host answers once its X store has verified the saved session.
        const startedAt = Date.now();
        console.info('[hotpot-probe] IS_TWITTER_LOGGED_IN request sent');
        const result = await iframeBridgeProvider.request(IframeBridgeMethod.IS_TWITTER_LOGGED_IN, {});
        console.info('[hotpot-probe] IS_TWITTER_LOGGED_IN answered', { result, ms: Date.now() - startedAt });
        return result.loggedIn;
    } catch (error) {
        console.warn('[hotpot-probe] IS_TWITTER_LOGGED_IN failed, treating as unknown', error);
        return null;
    }
}

async function readNativeTwitterLogin(): Promise<boolean | null> {
    if (!(await getNativeMethods()).includes(SupportedMethod.IS_PLATFORM_LOGIN)) return null;

    const result = await nativeBridgeProvider.request(SupportedMethod.IS_PLATFORM_LOGIN, { platform: 'twitter' });
    return result === 'true';
}

/**
 * Sign in through the host, resolving to whether it worked. Resolves `null` when the host owns the
 * flow and reports nothing back (the iframe host's login modal, or a navigation to /signup).
 */
export async function requestLogin(source?: string): Promise<boolean | null> {
    if (isEmbedded()) {
        void iframeBridgeProvider.request(IframeBridgeMethod.LOGIN, {
            source,
            forceOpen: true,
        });
        return null;
    }

    if (isNative()) {
        const platform = source === Source.Twitter ? 'twitter' : 'firefly';
        try {
            const result = await nativeBridgeProvider.request(SupportedMethod.LOGIN, { platform });
            // The host replies with a token for `firefly` and 'true' / 'false' for social platforms.
            if (platform === 'firefly') void fireflyAuthClient.refresh();
            return result !== 'false';
        } catch {
            return false;
        }
    }

    window.location.assign(`${SITE_URL_OFFICIAL}${PageRoute.Signup}`);
    return null;
}

const EMBEDDED_LOGIN_POLL_INTERVAL_MS = 2 * 1000;
const EMBEDDED_LOGIN_POLL_TIMEOUT_MS = 2 * 60 * 1000;

/**
 * The web host's login modal reports nothing back, so watch its X session until it shows up.
 * Resolves `false` when it did not within two minutes.
 */
export async function waitForEmbeddedTwitterLogin(): Promise<boolean> {
    const deadline = Date.now() + EMBEDDED_LOGIN_POLL_TIMEOUT_MS;

    while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, EMBEDDED_LOGIN_POLL_INTERVAL_MS));
        if ((await readEmbeddedTwitterLogin()) === true) return true;
    }

    return false;
}

/** Open the host login focused on X (Twitter) binding. */
export function requestTwitterLogin() {
    return requestLogin(Source.Twitter);
}

/** Compose / tip-style flows wait on a person; default 3 min is too short. */
const INTERACTIVE_REQUEST_TIMEOUT_MS = 30 * 60 * 1000;

/** The quest is an X post: a cross post that only reached other platforms does not count. */
function composeSucceeded(result: Record<string, string | null> | void): boolean {
    if (!result || typeof result !== 'object') return false;
    return Boolean(result[Source.Twitter]);
}

/**
 * Open Firefly Compose with `text` as a plain post (no quote or reply: the Firefly app has no
 * such method, so any link to a post goes in `text`). Compose cross posts to every platform the
 * user is signed in to. Embedded, the web host turns known handles in `text` into per-platform
 * mentions and this resolves `true` only when it reports a published X post id — closing the
 * modal without posting returns `false`. In the Firefly app the mentions go in `mentions`; the
 * compose screen is a hand-off that reports no result, so this resolves `true` as soon as it
 * opens. Otherwise opens `fallbackUrl` and returns `false` (success cannot be verified).
 */
export async function requestCompose(text: string, fallbackUrl: string, mentions?: Mention[]): Promise<boolean> {
    if (isEmbedded()) {
        try {
            // COMPOSE is request-only by default; await the host so dismiss ≠ success.
            const result = await iframeBridgeProvider.request(
                IframeBridgeMethod.COMPOSE,
                { text },
                { awaitResponse: true, timeoutMs: INTERACTIVE_REQUEST_TIMEOUT_MS },
            );
            return composeSucceeded(result);
        } catch {
            return false;
        }
    }

    if (isNative()) {
        try {
            await nativeBridgeProvider.request(SupportedMethod.COMPOSE, {
                text: mentions && isAndroid() ? formatAndroidMentions(text, mentions) : text,
                mentions,
            });
            return true;
        } catch {
            return false;
        }
    }

    window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    return false;
}

/**
 * Follow an X account via the host's Twitter session when embedded or in the Firefly app.
 * Returns `true` only when the host confirms the follow. The app needs the numeric X user id
 * (`profileId`); without it, it opens the profile instead and returns `false`. Outside a host,
 * opens the intent URL and returns `false` (success cannot be verified).
 */
export async function requestFollowTwitter(handle: string, profileId?: string): Promise<boolean> {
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

    if (isNative()) {
        try {
            if (!profileId) {
                // A Firefly link, not x.com: the iOS host's `openUrl` drops x.com routes silently.
                await nativeBridgeProvider.request(SupportedMethod.OPEN_URL, {
                    url: `${SITE_URL_OFFICIAL}/profile/${SourceInURL.Twitter}/${encodeURIComponent(cleaned)}`,
                });
                return false;
            }

            // iOS drops `followTwitterUser` without replying when X is signed out; don't wait 3 min.
            if ((await isTwitterLoggedIn()) === false) {
                void requestTwitterLogin();
                return false;
            }

            const result = await timeout(
                nativeBridgeProvider.request(SupportedMethod.FOLLOW_TWITTER_USER, { id: profileId }),
                NATIVE_ACTION_TIMEOUT_MS,
            );
            return result === 'true';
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
