import {
    nativeBridgeProvider,
    type RequestArguments,
    type ResponseResult,
    SupportedEvent,
    type SupportedMethod,
} from '@dimensiondev/native-bridge';
import { bom } from '@dimensiondev/utils/bom';
import { delay } from '@dimensiondev/utils/delay';
import { timeout } from '@dimensiondev/utils/timeout';

const IOS_USER_AGENT_RE = /(iPhone|iPod|iPad)/i;

/** Upper bound on the wait for the iOS webview to finish loading. */
const READY_WAIT_MS = 1500;

/** The token reads are instant on a healthy host; the bridge's own 3 minute timeout is far too long to recover from. */
const REQUEST_TIMEOUT_MS = 5 * 1000;

const RETRY_DELAY_MS = 300;

const REQUEST_TIMEOUT_MESSAGE = '[firefly-auth] native request timeout';

let readyWait: Promise<void> | null = null;

/**
 * The iOS host drops bridge calls made before the webview has finished loading, and never replies to
 * them. Wait for its load event (once — later calls return immediately, so a host that never fires it
 * costs one wait, not one per request). Other hosts are ready as soon as the bridge exists.
 */
function waitForNativeReady(): Promise<void> {
    if (!IOS_USER_AGENT_RE.test(bom.navigator?.userAgent ?? '')) return Promise.resolve();

    readyWait ??= new Promise<void>((resolve) => {
        let stopListening = () => {};
        const done = () => {
            stopListening();
            resolve();
        };
        stopListening = nativeBridgeProvider.on(SupportedEvent.WEBVIEW_DID_FINISH_LOAD, done);
        setTimeout(done, READY_WAIT_MS);
    });
    return readyWait;
}

function isRequestTimeout(error: unknown): boolean {
    return error instanceof Error && error.message === REQUEST_TIMEOUT_MESSAGE;
}

function requestWithTimeout<T extends SupportedMethod>(method: T, params: RequestArguments[T]) {
    return timeout(nativeBridgeProvider.request(method, params), REQUEST_TIMEOUT_MS, REQUEST_TIMEOUT_MESSAGE);
}

/**
 * A native bridge read that waits for the host to be ready, gives up after a few seconds and retries
 * once when the host did not answer. Only for idempotent reads: an error the host replies with is
 * thrown as is, without a retry.
 */
export async function requestNative<T extends SupportedMethod>(
    method: T,
    params: RequestArguments[T],
): Promise<ResponseResult[T]> {
    await waitForNativeReady();

    try {
        return await requestWithTimeout(method, params);
    } catch (error) {
        if (!isRequestTimeout(error)) throw error;

        await delay(RETRY_DELAY_MS);
        return requestWithTimeout(method, params);
    }
}

function readTokenString(value: unknown): string | null {
    if (typeof value !== 'string') return null;

    const token = value.trim();
    // Some host builds stringify a missing token instead of replying with an empty one.
    if (!token || token === 'undefined' || token === 'null') return null;
    return token;
}

/**
 * Pull a usable token out of a host reply: a plain string, or an object carrying it as `token`,
 * `accessToken` or `access_token`. `null` when the host replied without one.
 */
export function normalizeNativeToken(raw: unknown): string | null {
    const direct = readTokenString(raw);
    if (direct) return direct;

    if (raw && typeof raw === 'object') {
        const { token, accessToken, access_token: legacyAccessToken } = raw as Record<string, unknown>;
        return readTokenString(token) ?? readTokenString(accessToken) ?? readTokenString(legacyAccessToken);
    }

    return null;
}
