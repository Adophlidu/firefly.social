import type { ProfileSource, SocialSource } from '@dimensiondev/enums';
import { FireflyApiError } from '@dimensiondev/utils/error';
import { parseJson } from '@dimensiondev/utils/parseJson';

import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { logger } from '#/libs/Logger.js';
import type { Session } from '#/providers/types/Session.js';

export class DecryptionError extends Error {
    override name = 'DecryptionFailed';

    constructor(message?: string) {
        super(message ?? 'Decryption failed');
    }
}

export class MalformedRequestError extends Error {
    override name = 'MalformedRequestError';

    constructor(message?: string) {
        super(message ?? 'Malformed request');
    }
}

export class FetchError extends Error {
    override name = 'FetchError';

    constructor(
        message: string,
        public url: string,
        public status: number,
        public statusText: string,
        public text: string,
    ) {
        super(message);
    }

    toThrow(): never {
        // exception tracker may truncate the message if it's too long
        logger.error(
            `[fetch error]: ${this.url} ${this.status} ${this.statusText} ${[this.message, this.text].join('\n')}`,
        );
        throw this;
    }

    static from(
        input: RequestInfo | URL | string,
        init: RequestInit | undefined,
        response: Response,
        text: string,
        message?: string,
    ) {
        const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();

        return new FetchError(
            message ??
                [
                    `[fetch] failed to fetch: ${method} ${response.status} ${response.statusText} ${response.url}`,
                    text,
                ].join('\n'),
            response.url,
            response.status,
            response.statusText,
            text,
        );
    }

    get errorMessage() {
        const parsed = parseJson<{ error?: string[] | string | { message?: string } }>(this.text);
        if (parsed?.error) {
            if (Array.isArray(parsed.error)) return parsed.error.join(', ');
            if (typeof parsed.error === 'string') return parsed.error;
            if (typeof parsed.error === 'object' && typeof parsed.error.message === 'string')
                return parsed.error.message;
            return 'Unknown error';
        }
        return;
    }
}

/**
 * Thrown when a Firefly API request fails auth unrecoverably — i.e. a 401 that
 * survived a token refresh (the refresh token itself is expired/revoked).
 * Surfaced to the global error boundary to render the signed-out screen.
 */
export class FireflyUnauthorizedError extends Error {
    override name = 'FireflyUnauthorizedError';

    constructor(message?: string) {
        super(message ?? 'Firefly session is unauthorized.');
    }

    static is(error: unknown): error is FireflyUnauthorizedError {
        return (
            error instanceof FireflyUnauthorizedError ||
            (error instanceof Error && error.name === 'FireflyUnauthorizedError')
        );
    }
}

export class FarcasterPatchSignerError extends Error {
    override name = 'FarcasterPatchSignerError';

    constructor(public fid: number) {
        super(`Failed to patch signer key to Farcaster session: ${fid}`);
    }
}

export class FarcasterInvalidSignerKey extends Error {
    override name = 'FarcasterInvalidSignerKey';

    constructor(message?: string) {
        super(message ?? 'Invalid Farcaster signer key.');
    }
}

export class FireflyAccountAbsentError extends Error {
    override name = 'FireflyAccountAbsentError';
    constructor(public source: ProfileSource) {
        super(`This ${source} account does not exists.`);
    }
}

export class FireflyAlreadyBoundError extends Error {
    override name = 'FireflyAlreadyBoundError';

    constructor(
        public source: ProfileSource,
        public profileId?: string,
        public session?: Session,
    ) {
        super(`This ${source} account has already bound to another Firefly account.`);
    }
}

export class FireflyBindTimeoutError extends Error {
    override name = 'FireflyBindTimeoutError';
    constructor(public source: ProfileSource) {
        super(`Bind ${source} account to Firefly timeout.`);
    }
}

export class FireflyFidNotRegisteredError extends Error {
    override name = 'FireflyFidNotRegisteredError';

    constructor(message?: string) {
        super(message ?? 'Your account has not registered this fid on Firefly');
    }
}

export class InvalidOrbPermissionError extends Error {
    override name = 'InvalidOrbPermissionError';

    constructor() {
        super('Invalid Orb permission.');
    }
}

export class RpcError extends Error {
    override name = 'RpcError';

    constructor(message?: string) {
        super(message ?? 'RPC Error.');
    }
}

export class SwitchChainError extends Error {
    override name = 'SwitchChainError';

    constructor(chainName?: string) {
        super(
            chainName
                ? `Please switch to the ${chainName} network in your wallet.`
                : `Please switch to the correct network in your wallet.`,
        );
    }
}

export class ChainConfigMismatchError extends Error {
    override name = 'ChainConfigMismatchError';

    constructor(message?: string) {
        super(message ?? 'Chain config mismatch.');
    }
}

export class CreateScheduleError extends Error {
    override name = 'CreateScheduleError';

    constructor(
        public override message: string,
        public description?: string,
    ) {
        super(message);
    }
}

export class OTPExceededMaximumLimit extends Error {
    override name = 'OTPExceededMaximumLimit';

    constructor(message?: string) {
        super(message ?? 'OTP exceeded maximum limit.');
    }
}

export class LoginEmailError extends Error {
    override name = 'LoginEmailError';

    constructor(message?: string) {
        super(message ?? 'The code you have entered is incorrect, please try again.');
    }
}

export class AccountSuspendedError extends Error {
    override name = 'AccountSuspendedError';

    constructor(handle: string, source: ProfileSource, message?: string) {
        super(message ?? `Account suspended with handle=${handle}, source=${source}.`);
    }
}

export class WalletAddressMismatchError extends Error {
    override name = 'WalletAddressMismatchError';

    constructor(message?: string) {
        super(message ?? 'Wallet address mismatch.');
    }
}

export class WalletNotConnectedError extends Error {
    override name = 'WalletNotConnectedError';
}

export class SessionExpiredError extends Error {
    override name = 'SessionExpiredError';

    constructor(
        public source: SocialSource,
        message?: string,
    ) {
        super(message ?? `${resolveSourceName(source)} session has been expired.`);
    }
}

/**
 * Thrown after a cross-post when some platforms failed. The failure has already
 * been shown to the user with a retry prompt, so the caller can stop here.
 */
export class PostFailedError extends Error {
    override name = 'PostFailedError';
}

/**
 * Thrown when a Lens post/reply/quote fails to publish because the author
 * hasn't joined the club (Lens group) it's gated behind.
 */
export class LensClubGatedError extends Error {
    override name = 'LensClubGatedError';

    constructor(
        public clubAddress: string,
        options?: ErrorOptions,
    ) {
        super('Only club members can post to this content.', options);
    }
}

export class NitterError extends Error {
    override name = 'NitterError';

    constructor(url: string, message?: string) {
        super(`[NitterError] ${url} ${message || 'Unknown nitter error.'}`);
    }
}

export class TweetUnavailableError extends Error {
    static message = "You're unable to view this Post because this account owner limits who can view their Posts.";
    override name = 'TweetUnavailableError';
}

/**
 * The X (Twitter) API rejected the request because the app-level credentials
 * are no longer valid — e.g. the pre-migration client key lost its paid plan
 * and X now answers with "spend cap reached" / "client-not-enrolled". The stored
 * session can't recover on its own; the user has to sign in to X again.
 */
export class TwitterAppCredentialRevokedError extends Error {
    override name = 'TwitterAppCredentialRevokedError';

    constructor(message?: string) {
        super(message ?? 'Your X login is no longer valid. Please sign in to X again.');
    }
}

/**
 * A Firefly `{ code, error, data }` failure that keeps `data`. Renaiss routes put the upstream
 * reason there (`{ code: 2697, data: { code: 'INSUFFICIENT_USDT_AMOUNT' } }`), which
 * `resolveFireflyResponseData` drops.
 */
export class FireflyApiDataError extends FireflyApiError {
    override name = 'FireflyApiDataError';

    constructor(
        message: string,
        code?: number,
        public data?: unknown,
        public status?: number,
    ) {
        super(message, code);
    }

    /** The upstream reason from `data.code`, e.g. `INSUFFICIENT_USDT_AMOUNT`. */
    get dataCode(): string | undefined {
        if (!this.data || typeof this.data !== 'object') return;
        const code = (this.data as { code?: unknown }).code;
        return typeof code === 'string' ? code : undefined;
    }

    /** Builds the error from a failed envelope; `null` when the value is not a failed envelope. */
    static fromEnvelope(envelope: unknown, status?: number): FireflyApiDataError | null {
        if (!envelope || typeof envelope !== 'object') return null;
        const { code, error, data } = envelope as { code?: unknown; error?: unknown; data?: unknown };
        const numericCode = typeof code === 'number' ? code : undefined;
        if (!error && (numericCode === undefined || numericCode === 0)) return null;

        const message =
            (Array.isArray(error)
                ? error.find((x) => typeof x === 'string')
                : typeof error === 'string'
                  ? error
                  : '') ||
            (data && typeof data === 'object' && typeof (data as { message?: unknown }).message === 'string'
                ? (data as { message: string }).message
                : '') ||
            'Unknown error';
        return new FireflyApiDataError(message, numericCode, data, status);
    }
}
