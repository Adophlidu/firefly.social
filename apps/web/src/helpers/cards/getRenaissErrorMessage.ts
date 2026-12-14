import { FireflyApiError, NetworkError } from '@dimensiondev/utils/error';
import { t } from '@lingui/core/macro';

import { FetchError, FireflyApiDataError } from '#/constants/error.js';
import { GachaPullResultError, GachaPullSessionError } from '#/helpers/cards/parseGachaPullEvents.js';

/** The pull was submitted twice with the same signature; the first one may have gone through. */
const DUPLICATE_PULL_CODE = 2701;

/**
 * Payment PIN guard of the hosted EOA submissions (pull, buyback, withdraw, marketplace): 2653 = the user
 * has a PIN but sent no `privy_code_hash`, 2652 = wrong PIN. Both come as HTTP 401.
 */
const PIN_CODE_REQUIRED_CODE = 2653;
const INVALID_PARAMETER_CODE = 1001;
const PIN_CODE_INVALID_CODE = 2652;

/** Upstream reasons that mean the pull was sent but its result never reached us. */
const PENDING_PULL_DATA_CODES = new Set(['GACHA_V3_STREAM_TIMEOUT', 'GACHA_STREAM_FAILED']);

/** Upstream reasons of an offer that can no longer be accepted. */
const EXPIRED_OFFER_DATA_CODES = new Set(['MATCHING_ASK_NOT_FOUND', 'ACTIVE_ASK_NOT_FOUND']);

function getCode(error: unknown) {
    return error instanceof FireflyApiError ? error.code : undefined;
}

function getDataCode(error: unknown) {
    return error instanceof FireflyApiDataError ? error.dataCode : undefined;
}

/**
 * A dropped connection or a request the browser gave up on; nothing was answered. Covers the
 * `NetworkError` that `helpers/fetch.ts` wraps `TypeError: Failed to fetch` and offline failures in,
 * and an `AbortError`: the Cards requests never pass a user abort signal, so an abort is always the
 * browser's (a timeout or a torn-down connection).
 */
export function isRenaissNetworkError(error: unknown) {
    if (error instanceof TypeError || error instanceof NetworkError) return true;
    if (error instanceof Error && ['TimeoutError', 'NetworkError', 'AbortError'].includes(error.name)) return true;
    return error instanceof FetchError && error.status >= 500 && !getCode(error);
}

/** Firefly codes and upstream reasons that reject a pull outright: nothing was charged. */
const REJECTED_PULL_CODES = new Set([
    1001,
    PIN_CODE_INVALID_CODE,
    PIN_CODE_REQUIRED_CODE,
    2696,
    2698,
    2699,
    2702,
    2703,
    2704,
]);
const REJECTED_PULL_DATA_CODES = new Set([
    'INSUFFICIENT_USDT_AMOUNT',
    'CARD_PACK_NOT_FOUND',
    'BUILDER_USER_NOT_ONBOARDED',
    'INSUFFICIENT_ALLOWANCE',
    'RATE_LIMITED',
    'EOA_PURCHASE_REJECTED',
]);

/** 4xx statuses that may be answered again on a retry, so they do not reject a request outright. */
const RETRYABLE_CLIENT_STATUSES = new Set([408, 429]);

/**
 * An error envelope answered with a 4xx status (other than 408 / 429): the server read the request
 * and refused it. For the pull POST it arrives before a session exists, so nothing was charged.
 */
function isClientRejectionEnvelope(error: unknown): error is FireflyApiDataError {
    if (!(error instanceof FireflyApiDataError) || error.status === undefined) return false;
    return error.status >= 400 && error.status < 500 && !RETRYABLE_CLIENT_STATUSES.has(error.status);
}

/**
 * Whether a pull whose POST was already sent may still have gone through. Everything counts except
 * an explicit rejection (a 4xx error envelope, bad request, account not ready, balance, pack gone)
 * and a session that ended `failed` for a definitive reason, so a submitted pull is never offered
 * for a retry.
 */
export function isSubmittedPullPendingError(error: unknown) {
    if (isGachaPullPendingError(error)) return true;
    if (error instanceof GachaPullSessionError) return false;
    if (isClientRejectionEnvelope(error)) return false;
    const dataCode = getDataCode(error);
    if (dataCode) return !REJECTED_PULL_DATA_CODES.has(dataCode);
    const code = getCode(error);
    return code === undefined || !REJECTED_PULL_CODES.has(code);
}

/** A short, message-free code for telemetry: the upstream `data.code`, the Firefly code or the error name. */
export function getRenaissErrorCode(error: unknown): string {
    const dataCode = getDataCode(error);
    if (dataCode) return dataCode;
    const code = getCode(error);
    if (code !== undefined) return String(code);
    if (error instanceof GachaPullResultError) return `${error.name}:${error.reason}`;
    if (error instanceof Error) return error.name || 'Error';
    return 'unknown';
}

/** `INSUFFICIENT_USDT_AMOUNT`: the hosted EOA cannot pay for the pull; the user should deposit. */
export function isInsufficientBalanceError(error: unknown) {
    return getDataCode(error) === 'INSUFFICIENT_USDT_AMOUNT';
}

/** `CARD_PACK_NOT_FOUND`: the machine is gone or restocking; the pack should be refetched. */
export function isCardPackNotFoundError(error: unknown) {
    return getDataCode(error) === 'CARD_PACK_NOT_FOUND';
}

/**
 * The pull may have succeeded even though we have no result: a session that never settled or
 * whose stream ended before the reveal, an upstream stream timeout or failure, a short or empty
 * result, or a duplicate submission (2701). Never retry; read the pull history.
 */
export function isGachaPullPendingError(error: unknown) {
    if (error instanceof GachaPullResultError) return true;
    if (error instanceof GachaPullSessionError && error.isPending) return true;
    if (getCode(error) === DUPLICATE_PULL_CODE) return true;
    const dataCode = getDataCode(error);
    return !!dataCode && PENDING_PULL_DATA_CODES.has(dataCode);
}

/** 2653: the user has a payment PIN and the submission carried no `privy_code_hash`. */
export function isPinCodeRequiredError(error: unknown) {
    return getCode(error) === PIN_CODE_REQUIRED_CODE;
}

/** 1001 on a buyback submit: the authorization no longer matches a listed offer (its price tier moved on). */
export function isInvalidParameterError(error: unknown) {
    return getCode(error) === INVALID_PARAMETER_CODE;
}

/** The buyback offer expired or was already taken. */
export function isBuybackOfferExpiredError(error: unknown) {
    const dataCode = getDataCode(error);
    if (!dataCode) return false;
    return EXPIRED_OFFER_DATA_CODES.has(dataCode) || dataCode.includes('EXPIRED');
}

function getUpstreamMessage(dataCode: string | undefined) {
    switch (dataCode) {
        case 'INSUFFICIENT_USDT_AMOUNT':
            return t`Insufficient balance. Deposit USDT to your Cards account and try again.`;
        case 'CARD_PACK_NOT_FOUND':
            return t`This pack is no longer available.`;
        case 'GACHA_V3_STREAM_TIMEOUT':
        case 'GACHA_STREAM_FAILED':
            return t`Your pull may still be processing. Check your collection in a moment.`;
        case 'BUILDER_USER_NOT_ONBOARDED':
            return t`Your Cards account is not set up yet. Please try again.`;
        case 'INSUFFICIENT_ALLOWANCE':
            return t`Your Cards account is not ready to pay yet. Please try again in a moment.`;
        case 'MATCHING_ASK_NOT_FOUND':
        case 'ACTIVE_ASK_NOT_FOUND':
            return t`Buy back offer has expired.`;
        case 'COLLECTIBLE_ONCHAIN_OWNER_MISMATCH':
            return t`The ownership of this card has changed.`;
        case 'RATE_LIMITED':
            return t`Too many requests. Please wait a moment and try again.`;
        default:
            if (dataCode?.includes('EXPIRED')) return t`Buy back offer has expired.`;
            return null;
    }
}

/** A user-facing message for any error from the Renaiss routes, the pull session or account setup. */
export function getRenaissErrorMessage(error: unknown): string {
    if (error instanceof GachaPullResultError || (error instanceof GachaPullSessionError && error.isPending)) {
        return t`Your pull may still be processing. Check your collection in a moment.`;
    }
    // Matched by name: the class lives in a hook, which helpers must not import.
    if (error instanceof Error && error.name === 'RenaissAccountTimeoutError') {
        return t`Setting up your Cards account is taking longer than expected. Please try again in a few minutes.`;
    }

    const upstream = getUpstreamMessage(getDataCode(error));
    if (upstream) return upstream;

    switch (getCode(error)) {
        case 1001:
            return t`Invalid request. Please refresh the page and try again.`;
        case 2696:
            return t`Cards is temporarily unavailable. Please try again later.`;
        case 2698:
            return t`This wallet is not linked to your Firefly account.`;
        case 2699:
        case 2702:
        case 2704:
            return t`Your Cards account is not set up yet. Please try again.`;
        case 2700:
            return t`Your Cards account is still being set up. Please try again in a moment.`;
        case DUPLICATE_PULL_CODE:
            return t`Your pull may still be processing. Check your collection in a moment.`;
        case 2703:
            return t`Your Cards account is not ready yet. Please try again in a moment.`;
        // Reached only when the wallet iframe could not be asked for the hash (see `withWalletPinCode`).
        case PIN_CODE_REQUIRED_CODE:
            return t`This action needs your wallet payment PIN. Open the Firefly wallet to continue.`;
        case PIN_CODE_INVALID_CODE:
            return t`Wrong payment PIN.`;
    }

    // An unmapped refusal: the server's own reason tells the user more than the generic message.
    if (isClientRejectionEnvelope(error) && error.message && error.message !== 'Unknown error') return error.message;

    if (isRenaissNetworkError(error)) return t`Network error. Please check your connection and try again.`;

    return t`Something went wrong. Please try again.`;
}
