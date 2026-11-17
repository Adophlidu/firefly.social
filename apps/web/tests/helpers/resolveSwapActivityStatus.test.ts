import { describe, expect, test } from 'vitest';

import { createSwapActivity } from '@tests/fixtures/swapActivity.js';

import type { SwapToken } from '#/providers/types/Firefly.js';
import {
    hasSwapDetailTimedOut,
    isSwapIntentActivity,
    resolveSwapActivityStatus,
    resolveSwapDetailRefetchInterval,
    shouldKeepSwapDetailPending,
} from '#/helpers/resolveSwapActivityStatus.js';

function createToken(overrides: Partial<SwapToken> = {}): SwapToken {
    return {
        logo: '',
        symbol: 'ETH',
        amount_usd: '1',
        amount_num: '1',
        amount_str: '1',
        name: 'Ether',
        decimal: 18,
        price: '1',
        address: '0x2222222222222222222222222222222222222222',
        ...overrides,
    };
}

describe('isSwapIntentActivity', () => {
    test.each([
        [{ is_intent: true }, false],
        [{ isIntent: true }, false],
        [{ intent_status: 0 }, false],
        [{ intentStatus: 5 }, false],
        [{}, true],
    ] as const)('recognizes intent identity from activity metadata or known route context', (activity, knownIntent) => {
        expect(isSwapIntentActivity(activity, knownIntent)).toBe(true);
    });

    test('does not classify a regular activity as intent', () => {
        expect(isSwapIntentActivity({ is_intent: false, tx_status: 'success' })).toBe(false);
    });
});

describe('resolveSwapActivityStatus', () => {
    test.each([-7, -6, -2, -1])('maps intent status %i to failed', (intentStatus) => {
        expect(
            resolveSwapActivityStatus(createSwapActivity({ intent_status: intentStatus, tx_status: 'pending' })),
        ).toBe('fail');
    });

    test('maps settled intent orders to success', () => {
        expect(resolveSwapActivityStatus(createSwapActivity({ intent_status: 1, tx_status: 'pending' }))).toBe(
            'success',
        );
    });

    test.each([0, 3, 5, 99])('maps pending and unknown intent status %i to pending', (intentStatus) => {
        expect(resolveSwapActivityStatus(createSwapActivity({ intent_status: intentStatus, tx_status: 'fail' }))).toBe(
            'pending',
        );
    });

    test.each([
        ['success', 'success'],
        ['fail', 'fail'],
        ['pending', 'pending'],
    ] as const)(
        'falls back to transaction status %s when intent status is absent',
        (transactionStatus, expectedStatus) => {
            expect(resolveSwapActivityStatus({ is_intent: true, tx_status: transactionStatus })).toBe(expectedStatus);
            expect(resolveSwapActivityStatus({ isIntent: true, txStatus: transactionStatus })).toBe(expectedStatus);
        },
    );

    test('accepts camel-case intent fields', () => {
        expect(resolveSwapActivityStatus({ isIntent: true, intentStatus: 5, txStatus: 'fail' })).toBe('pending');
        expect(resolveSwapActivityStatus({ isIntent: true, intentStatus: 1 })).toBe('success');
    });

    test('does not throw when transaction status is absent', () => {
        expect(() => resolveSwapActivityStatus({})).not.toThrow();
        expect(resolveSwapActivityStatus({})).toBe('fail');
    });
});

describe('resolveSwapDetailRefetchInterval', () => {
    test('keeps an unindexed intent mounted until a later poll returns activity', () => {
        const states = [null, createSwapActivity({ is_intent: true, intent_status: 3 })].map((activity) =>
            shouldKeepSwapDetailPending({ activity, polling: false, isIntent: true }),
        );

        expect(states).toEqual([true, false]);
        expect(resolveSwapDetailRefetchInterval({ activity: null, polling: false, isIntent: true })).toBe(2000);
    });

    test('allows a missing regular non-polling transaction to reach not-found handling', () => {
        expect(shouldKeepSwapDetailPending({ activity: null, polling: false, isIntent: false })).toBe(false);
    });

    test('keeps polling a pending intent even after owner data is available', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: createSwapActivity({ is_intent: true, intent_status: 3 }),
                polling: false,
                isIntent: false,
            }),
        ).toBe(2000);
    });

    test.each(['success', 'fail'] as const)(
        'stops polling an intent whose transaction fallback is %s',
        (transactionStatus) => {
            expect(
                resolveSwapDetailRefetchInterval({
                    activity: { is_intent: true, tx_status: transactionStatus },
                    polling: false,
                    isIntent: false,
                }),
            ).toBe(false);
        },
    );

    test('keeps polling an intent whose transaction fallback is pending', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: { is_intent: true, tx_status: 'pending' },
                polling: false,
                isIntent: false,
            }),
        ).toBe(2000);
    });

    test('recognizes camel-case intent metadata while polling', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: { isIntent: true, intentStatus: 99, txStatus: 'success' },
                polling: false,
                isIntent: false,
            }),
        ).toBe(2000);
    });

    test('keeps polling intent status metadata even when the intent flag is absent', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: { intent_status: 5, tx_status: 'success' },
                polling: false,
                isIntent: false,
            }),
        ).toBe(2000);
    });

    test.each([-1, 1])('stops polling terminal intent status %i', (intentStatus) => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: createSwapActivity({ is_intent: true, intent_status: intentStatus }),
                polling: true,
                isIntent: true,
            }),
        ).toBe(false);
    });

    test('stops polling a fully indexed swap', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: createSwapActivity({
                    tx_status: 'success',
                    from_token: createToken(),
                    to_token: createToken(),
                }),
                polling: true,
                isIntent: false,
            }),
        ).toBe(false);
    });

    test('stops polling a failed swap even before its token legs are indexed', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: createSwapActivity({ owner: '', tx_status: 'fail' }),
                polling: true,
                isIntent: false,
            }),
        ).toBe(false);
    });

    test.each([
        ['both legs missing', { from_token: null, to_token: null }],
        ['only the receiving leg missing', { from_token: createToken(), to_token: null }],
    ] as const)('keeps polling a successful swap with %s', (_, tokens) => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: createSwapActivity({ tx_status: 'success', ...tokens }),
                polling: true,
                isIntent: false,
            }),
        ).toBe(2000);
    });

    // A shared link never carries `polling=true`, so an unindexed swap opened from one still has
    // to refresh itself or it renders a blank owner and a missing token card until a manual reload.
    test('keeps polling an unindexed swap opened outside the post-swap flow', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: createSwapActivity({
                    owner: '',
                    tx_status: 'success',
                    from_token: createToken(),
                    to_token: createToken(),
                }),
                polling: false,
                isIntent: false,
            }),
        ).toBe(2000);
    });

    test('gives up once the poll window is spent', () => {
        const options = {
            activity: createSwapActivity({ tx_status: 'pending' }),
            polling: true,
            isIntent: false,
        };

        expect(resolveSwapDetailRefetchInterval({ ...options, elapsedMs: 119_000 })).toBe(2000);
        expect(resolveSwapDetailRefetchInterval({ ...options, elapsedMs: 120_000 })).toBe(false);
    });

    // Stopping the poll is not enough on its own: the page would otherwise spin forever on a
    // request nothing is retrying any more, so the pending gate has to release too.
    test('releases the pending gate once the poll window is spent', () => {
        const options = { activity: null, polling: true, isIntent: false };

        expect(shouldKeepSwapDetailPending({ ...options, elapsedMs: 119_000 })).toBe(true);
        expect(shouldKeepSwapDetailPending({ ...options, elapsedMs: 120_000 })).toBe(false);
    });
});

describe('hasSwapDetailTimedOut', () => {
    // The realtime placeholder the backend returns for an unindexed transaction: pending, no
    // owner, no token legs. It must not be rendered as swap data once polling has given up.
    const placeholder = createSwapActivity({ owner: '', tx_status: 'pending', block_number: '0' });

    test('flags the placeholder once the poll window is spent', () => {
        const options = { activity: placeholder, polling: true, isIntent: false };

        expect(hasSwapDetailTimedOut({ ...options, elapsedMs: 119_000 })).toBe(false);
        expect(hasSwapDetailTimedOut({ ...options, elapsedMs: 120_000 })).toBe(true);
    });

    test('does not flag an indexed swap even after the window is spent', () => {
        expect(
            hasSwapDetailTimedOut({
                activity: createSwapActivity({
                    tx_status: 'success',
                    from_token: createToken(),
                    to_token: createToken(),
                }),
                polling: true,
                isIntent: false,
                elapsedMs: 120_000,
            }),
        ).toBe(false);
    });

    test('does not flag a failed swap that settled without token legs', () => {
        expect(
            hasSwapDetailTimedOut({
                activity: createSwapActivity({ owner: '', tx_status: 'fail' }),
                polling: true,
                isIntent: false,
                elapsedMs: 120_000,
            }),
        ).toBe(false);
    });

    test('does not flag before the window is spent even when nothing resolves', () => {
        expect(hasSwapDetailTimedOut({ activity: placeholder, polling: true, isIntent: false, elapsedMs: 0 })).toBe(
            false,
        );
    });
});
