import { FireflyApiError, NetworkError } from '@dimensiondev/utils/error';
import { describe, expect, test } from 'vitest';

import { FetchError, FireflyApiDataError } from '#/constants/error.js';
import {
    getRenaissErrorCode,
    getRenaissErrorMessage,
    isBuybackOfferExpiredError,
    isCardPackNotFoundError,
    isGachaPullPendingError,
    isInsufficientBalanceError,
    isRenaissNetworkError,
    isSubmittedPullPendingError,
} from '#/helpers/cards/getRenaissErrorMessage.js';
import { GachaPullResultError, GachaPullSessionError } from '#/helpers/cards/parseGachaPullEvents.js';

const PENDING = 'Your pull may still be processing. Check your collection in a moment.';
const GENERIC = 'Something went wrong. Please try again.';

function upstream(dataCode: string) {
    return new FireflyApiDataError(dataCode, 2697, { code: dataCode });
}

describe('getRenaissErrorMessage', () => {
    test.each([
        ['INSUFFICIENT_USDT_AMOUNT', 'Insufficient balance. Deposit USDT to your Cards account and try again.'],
        ['CARD_PACK_NOT_FOUND', 'This pack is no longer available.'],
        ['GACHA_V3_STREAM_TIMEOUT', PENDING],
        ['GACHA_STREAM_FAILED', PENDING],
        ['MATCHING_ASK_NOT_FOUND', 'Buy back offer has expired.'],
        ['BUYBACK_OFFER_EXPIRED', 'Buy back offer has expired.'],
        ['RATE_LIMITED', 'Too many requests. Please wait a moment and try again.'],
        ['COLLECTIBLE_ONCHAIN_OWNER_MISMATCH', 'The ownership of this card has changed.'],
    ])('maps upstream %s', (dataCode, message) => {
        expect(getRenaissErrorMessage(upstream(dataCode))).toBe(message);
    });

    test.each([
        [1001, 'Invalid request. Please refresh the page and try again.'],
        [2696, 'Cards is temporarily unavailable. Please try again later.'],
        [2699, 'Your Cards account is not set up yet. Please try again.'],
        [2700, 'Your Cards account is still being set up. Please try again in a moment.'],
        [2701, PENDING],
        [2702, 'Your Cards account is not set up yet. Please try again.'],
        [2703, 'Your Cards account is not ready yet. Please try again in a moment.'],
        [2704, 'Your Cards account is not set up yet. Please try again.'],
    ])('maps Firefly code %d', (code, message) => {
        expect(getRenaissErrorMessage(new FireflyApiDataError('x', code))).toBe(message);
        expect(getRenaissErrorMessage(new FireflyApiError('x', code))).toBe(message);
    });

    test('falls back to the code when the upstream reason is unknown', () => {
        expect(getRenaissErrorMessage(new FireflyApiDataError('x', 2703, { code: 'SOMETHING_NEW' }))).toBe(
            'Your Cards account is not ready yet. Please try again in a moment.',
        );
        expect(getRenaissErrorMessage(upstream('SOMETHING_NEW'))).toBe(GENERIC);
    });

    test('maps result, timeout and network errors', () => {
        expect(getRenaissErrorMessage(new GachaPullResultError('count', 'short'))).toBe(PENDING);

        const timeout = new Error('timeout');
        timeout.name = 'RenaissAccountTimeoutError';
        expect(getRenaissErrorMessage(timeout)).toMatch(/taking longer than expected/);

        expect(getRenaissErrorMessage(new TypeError('Failed to fetch'))).toMatch(/Network error/);
        expect(getRenaissErrorMessage(new FetchError('bad gateway', '/x', 502, 'Bad Gateway', ''))).toMatch(
            /Network error/,
        );
    });

    test('shows the server reason of an unmapped 4xx envelope', () => {
        const rejected = new FireflyApiDataError(
            'SAFE addresses are not supported by v2',
            2697,
            { code: 'EOA_PURCHASE_REJECTED' },
            400,
        );
        expect(getRenaissErrorMessage(rejected)).toBe('SAFE addresses are not supported by v2');
        // Mapped reasons and codes still win over the server text.
        expect(getRenaissErrorMessage(new FireflyApiDataError('raw', 2697, { code: 'CARD_PACK_NOT_FOUND' }, 404))).toBe(
            'This pack is no longer available.',
        );
        expect(getRenaissErrorMessage(new FireflyApiDataError('raw', 2703, undefined, 400))).toBe(
            'Your Cards account is not ready yet. Please try again in a moment.',
        );
        // 5xx, 408 / 429 and status-less errors keep the generic message.
        expect(getRenaissErrorMessage(new FireflyApiDataError('raw', 2697, { code: 'X' }, 500))).toBe(GENERIC);
        expect(getRenaissErrorMessage(new FireflyApiDataError('raw', 2697, { code: 'X' }, 429))).toBe(GENERIC);
        expect(getRenaissErrorMessage(new FireflyApiDataError('Unknown error', 2697, { code: 'X' }, 400))).toBe(
            GENERIC,
        );
    });

    test('defaults to the generic message', () => {
        expect(getRenaissErrorMessage(new Error('boom'))).toBe(GENERIC);
        expect(getRenaissErrorMessage(undefined)).toBe(GENERIC);
        expect(getRenaissErrorMessage('oops')).toBe(GENERIC);
    });
});

describe('error predicates', () => {
    test('classify pull outcomes', () => {
        expect(isGachaPullPendingError(upstream('GACHA_V3_STREAM_TIMEOUT'))).toBe(true);
        expect(isGachaPullPendingError(new FireflyApiDataError('dup', 2701))).toBe(true);
        expect(isGachaPullPendingError(new GachaPullResultError('missing', 'none'))).toBe(true);
        expect(isGachaPullPendingError(upstream('INSUFFICIENT_USDT_AMOUNT'))).toBe(false);

        expect(isInsufficientBalanceError(upstream('INSUFFICIENT_USDT_AMOUNT'))).toBe(true);
        expect(isCardPackNotFoundError(upstream('CARD_PACK_NOT_FOUND'))).toBe(true);
        expect(isBuybackOfferExpiredError(upstream('ACTIVE_ASK_NOT_FOUND'))).toBe(true);
        expect(isBuybackOfferExpiredError(new Error('x'))).toBe(false);

        expect(isRenaissNetworkError(new TypeError('Failed to fetch'))).toBe(true);
        expect(isRenaissNetworkError(new FireflyApiDataError('x', 2703))).toBe(false);
    });
});

describe('network errors', () => {
    test('the NetworkError from helpers/fetch counts as a network error', () => {
        const error = new NetworkError('Failed to fetch /v1/renaiss/gacha/pull/stream: TypeError: Failed to fetch');
        expect(isRenaissNetworkError(error)).toBe(true);
        expect(getRenaissErrorMessage(error)).toMatch(/Network error/);
    });

    test('timeouts and browser aborts count as network errors', () => {
        expect(isRenaissNetworkError(new DOMException('timed out', 'TimeoutError'))).toBe(true);
        expect(isRenaissNetworkError(new DOMException('aborted', 'AbortError'))).toBe(true);
        expect(isRenaissNetworkError(new Error('boom'))).toBe(false);
    });
});

describe('isSubmittedPullPendingError', () => {
    test('anything after the stream request was sent may still be processing', () => {
        expect(isSubmittedPullPendingError(new NetworkError())).toBe(true);
        expect(isSubmittedPullPendingError(new TypeError('Failed to fetch'))).toBe(true);
        expect(isSubmittedPullPendingError(new Error('boom'))).toBe(true);
        expect(isSubmittedPullPendingError(upstream('GACHA_STREAM_FAILED'))).toBe(true);
        expect(isSubmittedPullPendingError(upstream('SOMETHING_NEW'))).toBe(true);
        expect(isSubmittedPullPendingError(new FireflyApiDataError('dup', 2701))).toBe(true);
    });

    test('explicit rejections are not pending', () => {
        expect(isSubmittedPullPendingError(upstream('INSUFFICIENT_USDT_AMOUNT'))).toBe(false);
        expect(isSubmittedPullPendingError(upstream('CARD_PACK_NOT_FOUND'))).toBe(false);
        expect(isSubmittedPullPendingError(new FireflyApiDataError('x', 2703))).toBe(false);
        expect(isSubmittedPullPendingError(new FireflyApiError('x', 1001))).toBe(false);
        expect(isSubmittedPullPendingError(upstream('EOA_PURCHASE_REJECTED'))).toBe(false);
    });

    test('any 4xx error envelope is a rejection, except 408 / 429', () => {
        const envelope = (status: number, dataCode = 'SOMETHING_NEW') =>
            new FireflyApiDataError('x', 2697, { code: dataCode }, status);
        expect(isSubmittedPullPendingError(envelope(400))).toBe(false);
        expect(isSubmittedPullPendingError(envelope(403))).toBe(false);
        expect(isSubmittedPullPendingError(new FireflyApiDataError('x', undefined, undefined, 422))).toBe(false);
        expect(isSubmittedPullPendingError(envelope(408))).toBe(true);
        expect(isSubmittedPullPendingError(envelope(429))).toBe(true);
        expect(isSubmittedPullPendingError(envelope(500))).toBe(true);
        expect(isSubmittedPullPendingError(envelope(502))).toBe(true);
        expect(isSubmittedPullPendingError(new FetchError('bad request', '/x', 400, 'Bad Request', ''))).toBe(true);
        // A pending reason or a duplicate stays pending whatever the status.
        expect(isSubmittedPullPendingError(envelope(400, 'GACHA_STREAM_FAILED'))).toBe(true);
        expect(isSubmittedPullPendingError(new FireflyApiDataError('dup', 2701, undefined, 409))).toBe(true);
    });
});

describe('getRenaissErrorCode', () => {
    test('prefers the upstream reason, then the Firefly code, then the error name', () => {
        expect(getRenaissErrorCode(upstream('GACHA_STREAM_FAILED'))).toBe('GACHA_STREAM_FAILED');
        expect(getRenaissErrorCode(new FireflyApiDataError('secret message', 2701))).toBe('2701');
        expect(getRenaissErrorCode(new GachaPullResultError('count', 'short'))).toBe('GachaPullResultError:count');
        expect(getRenaissErrorCode(new NetworkError('secret message'))).toBe('NetworkError');
        expect(getRenaissErrorCode('oops')).toBe('unknown');
    });
});

describe('pull sessions', () => {
    test('`submission_unknown`, `incomplete_stream` and a timeout are pending', () => {
        for (const reason of ['submission_unknown', 'incomplete_stream', 'session_timeout']) {
            const error = new GachaPullSessionError(reason);
            expect(isGachaPullPendingError(error)).toBe(true);
            expect(isSubmittedPullPendingError(error)).toBe(true);
            expect(getRenaissErrorMessage(error)).toBe(PENDING);
            expect(getRenaissErrorCode(error)).toBe(reason);
        }
    });

    test('any other failed session is a definitive failure, even after submitting', () => {
        const error = new GachaPullSessionError('pull_failed');
        expect(isGachaPullPendingError(error)).toBe(false);
        expect(isSubmittedPullPendingError(error)).toBe(false);
        expect(getRenaissErrorMessage(error)).toBe(GENERIC);
        expect(getRenaissErrorCode(error)).toBe('pull_failed');
    });

    test('a failed session keeps the upstream reason of its error event', () => {
        const rejected = new GachaPullSessionError('pull_failed', upstream('INSUFFICIENT_USDT_AMOUNT'));
        expect(isSubmittedPullPendingError(rejected)).toBe(false);
        expect(isInsufficientBalanceError(rejected)).toBe(true);
        expect(getRenaissErrorCode(rejected)).toBe('INSUFFICIENT_USDT_AMOUNT');

        const pending = new GachaPullSessionError('pull_failed', upstream('GACHA_STREAM_FAILED'));
        expect(isSubmittedPullPendingError(pending)).toBe(true);
    });
});

describe('payment PIN', () => {
    const pinError = (code: number) => new FireflyApiDataError('pin', code, undefined, 401);

    test('2653 asks for the wallet PIN, 2652 reports a wrong PIN', () => {
        expect(getRenaissErrorMessage(pinError(2653))).toBe(
            'This action needs your wallet payment PIN. Open the Firefly wallet to continue.',
        );
        expect(getRenaissErrorMessage(pinError(2652))).toBe('Wrong payment PIN.');
    });

    test('a PIN refusal rejects the pull: nothing was submitted', () => {
        expect(isSubmittedPullPendingError(pinError(2653))).toBe(false);
        expect(isSubmittedPullPendingError(new FireflyApiDataError('pin', 2652))).toBe(false);
    });
});
