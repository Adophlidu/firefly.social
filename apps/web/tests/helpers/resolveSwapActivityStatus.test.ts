import type { SwapActivity } from '#/providers/types/Firefly.js';
import { describe, expect, test } from 'vitest';

import {
    isSwapIntentActivity,
    resolveSwapActivityStatus,
    resolveSwapDetailRefetchInterval,
    shouldKeepSwapDetailPending,
} from '#/helpers/resolveSwapActivityStatus.js';

function createActivity(overrides: Partial<SwapActivity> = {}): SwapActivity {
    return {
        owner: '0x1111111111111111111111111111111111111111',
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: '0xhash',
        router_address: '',
        dex_name: '',
        dex_logo: '',
        timestamp: '1',
        block_number: '1',
        from_token: null,
        to_token: null,
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        followingSources: [],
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
        expect(resolveSwapActivityStatus(createActivity({ intent_status: intentStatus, tx_status: 'pending' }))).toBe(
            'fail',
        );
    });

    test('maps settled intent orders to success', () => {
        expect(resolveSwapActivityStatus(createActivity({ intent_status: 1, tx_status: 'pending' }))).toBe('success');
    });

    test.each([0, 3, 5, 99])('maps pending and unknown intent status %i to pending', (intentStatus) => {
        expect(resolveSwapActivityStatus(createActivity({ intent_status: intentStatus, tx_status: 'fail' }))).toBe(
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
        const states = [null, createActivity({ is_intent: true, intent_status: 3 })].map((activity) =>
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
                activity: createActivity({ is_intent: true, intent_status: 3 }),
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
                    activity: { owner: '0x1', is_intent: true, tx_status: transactionStatus },
                    polling: false,
                    isIntent: false,
                }),
            ).toBe(false);
        },
    );

    test('keeps polling an intent whose transaction fallback is pending', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: { owner: '0x1', is_intent: true, tx_status: 'pending' },
                polling: false,
                isIntent: false,
            }),
        ).toBe(2000);
    });

    test('recognizes camel-case intent metadata while polling', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: { owner: '0x1', isIntent: true, intentStatus: 99, txStatus: 'success' },
                polling: false,
                isIntent: false,
            }),
        ).toBe(2000);
    });

    test('keeps polling intent status metadata even when the intent flag is absent', () => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: { owner: '0x1', intent_status: 5, tx_status: 'success' },
                polling: false,
                isIntent: false,
            }),
        ).toBe(2000);
    });

    test.each([-1, 1])('stops polling terminal intent status %i', (intentStatus) => {
        expect(
            resolveSwapDetailRefetchInterval({
                activity: createActivity({ owner: '', is_intent: true, intent_status: intentStatus }),
                polling: true,
                isIntent: true,
            }),
        ).toBe(false);
    });
});
