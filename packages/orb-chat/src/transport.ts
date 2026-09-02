import { OrbChatError } from '#/errors.js';

/** Minimal fetch shape the client needs; the global fetch satisfies it. */
export type OrbChatFetch = (input: string, init: RequestInit) => Promise<Response>;

/** Optional diagnostics sink; structurally compatible with the host apps' loggers. */
export interface OrbChatLogger {
    warn?: (message: string, ...args: unknown[]) => void;
    error?: (message: string, error?: unknown, ...args: unknown[]) => void;
}

/**
 * Cap on the response body kept on a failed request. Enough to carry an upstream error payload into
 * the logs without pushing a large HTML error page through the exception tracker.
 */
const MAX_ERROR_BODY_LENGTH = 2048;

async function readErrorBody(response: Response) {
    try {
        const text = await response.text();
        return text.length > MAX_ERROR_BODY_LENGTH ? `${text.slice(0, MAX_ERROR_BODY_LENGTH)}…` : text;
    } catch {
        // A body that cannot be read must not mask the status code the caller actually needs.
        return undefined;
    }
}

export interface PostJsonOptions {
    url: string;
    accessToken: string;
    body: string;
    /** Abort the request after this many milliseconds; 0 or less disables the timeout. */
    timeoutMs: number;
    logger?: OrbChatLogger;
}

/**
 * Slim JSON transport: POST, decode, and turn a non-2xx response into a typed error carrying the
 * status and the (truncated) body, so the client can recognise a 401 and replay the request after a
 * token refresh while production failures stay diagnosable.
 *
 * Intentionally not the host app's fetch helper — a workspace package must stay free of the app's
 * session/telemetry plumbing, and the app's helper dispatches Firefly-session events on a 401 that
 * would misfire for an Orb 401.
 */
export async function postJson<T>(fetchImpl: OrbChatFetch, options: PostJsonOptions): Promise<T> {
    const { url, accessToken, body, timeoutMs, logger } = options;

    const response = await fetchImpl(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-access-token': accessToken,
        },
        body,
        // A stalled DM request otherwise hangs forever: the send bubble stays "sending" and the
        // realtime token never renews. Matches the timeout the app's fetch helper used to apply.
        ...(timeoutMs > 0 ? { signal: AbortSignal.timeout(timeoutMs) } : {}),
    });

    if (!response.ok) {
        const text = await readErrorBody(response);
        const error = new OrbChatError(`POST ${url} failed with status ${response.status}`, response.status, text);
        logger?.error?.('[orb-chat] request failed', error, { url, status: response.status, text });
        throw error;
    }

    return (await response.json()) as T;
}
