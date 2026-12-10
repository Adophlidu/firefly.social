import type { PerpsMutationSettled } from '@dimensiondev/iframe-bridge';
import { describe, expect, it } from 'vitest';

import {
    rememberPerpsPromptKey,
    resetPerpsClosePrompt,
    resolvePerpsCloseShare,
    resolvePerpsOrderShare,
    shouldPromptPerpsClose,
} from '#/components/Perps/perpsOrderShare.js';

const filled: PerpsMutationSettled = {
    type: 'PERPS_MUTATION_SETTLED',
    operation: 'place-order',
    status: 'success',
    coin: 'BTC',
    orderOutcome: 'filled',
    opensPosition: true,
    orderNotifications: [{ orderId: 1, status: 'filled', coin: 'BTC', side: 'B' }],
};

describe('resolvePerpsOrderShare', () => {
    it('offers a filled order that opened a position, on the side it took', () => {
        expect(resolvePerpsOrderShare(filled)).toEqual({ coin: 'BTC', side: 'long' });
        expect(
            resolvePerpsOrderShare({
                ...filled,
                coin: 'xyz:TSLA-USDC',
                orderNotifications: [{ orderId: 2, status: 'filled', side: 'A' }],
            }),
        ).toEqual({ coin: 'xyz:TSLA', side: 'short' });
    });

    it('skips an order that reduced a position or does not say', () => {
        expect(resolvePerpsOrderShare({ ...filled, opensPosition: false })).toBeNull();
        expect(resolvePerpsOrderShare({ ...filled, opensPosition: undefined })).toBeNull();
    });

    it('skips a resting order, a failure and other operations', () => {
        expect(resolvePerpsOrderShare({ ...filled, orderOutcome: 'resting' })).toBeNull();
        expect(resolvePerpsOrderShare({ ...filled, status: 'failed', orderOutcome: undefined })).toBeNull();
        expect(resolvePerpsOrderShare({ ...filled, operation: 'market-close', orderOutcome: undefined })).toBeNull();
    });

    it('skips when the side is unknown', () => {
        expect(resolvePerpsOrderShare({ ...filled, orderNotifications: undefined })).toBeNull();
    });
});

describe('resolvePerpsCloseShare', () => {
    it('offers a filled order the wallet says did not open a position', () => {
        expect(resolvePerpsCloseShare({ ...filled, opensPosition: false })).toEqual({ coin: 'BTC', orderIds: [1] });
    });

    it('offers a filled market or limit close, from its filled orders only', () => {
        expect(
            resolvePerpsCloseShare({
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'market-close',
                status: 'success',
                coin: 'xyz:TSLA-USDC',
                orderNotifications: [
                    { orderId: 3, status: 'filled', coin: 'xyz:TSLA', side: 'A' },
                    { orderId: 4, status: 'open' },
                ],
            }),
        ).toEqual({ coin: 'xyz:TSLA', orderIds: [3] });
    });

    it('skips an opening order, an unknown direction, a resting close and failures', () => {
        expect(resolvePerpsCloseShare(filled)).toBeNull();
        expect(resolvePerpsCloseShare({ ...filled, opensPosition: undefined })).toBeNull();
        expect(
            resolvePerpsCloseShare({
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'limit-close',
                status: 'success',
                coin: 'BTC',
                orderNotifications: [{ orderId: 5, status: 'open' }],
            }),
        ).toBeNull();
        expect(resolvePerpsCloseShare({ ...filled, opensPosition: false, status: 'failed' })).toBeNull();
        expect(resolvePerpsCloseShare({ ...filled, operation: 'cancel-order', orderOutcome: undefined })).toBeNull();
    });
});

describe('shouldPromptPerpsClose', () => {
    const address = '0xAbC0000000000000000000000000000000000001';

    it('prompts a partial cut once per position, whatever price the fills round to', () => {
        const prompted = new Set<string>();
        expect(shouldPromptPerpsClose(prompted, address, { coin: 'BTC', side: 'long', fullyClosed: false })).toBe(true);
        expect(
            shouldPromptPerpsClose(prompted, address.toLowerCase(), { coin: 'BTC', side: 'long', fullyClosed: false }),
        ).toBe(false);
        expect(shouldPromptPerpsClose(prompted, address, { coin: 'BTC', side: 'short', fullyClosed: false })).toBe(
            true,
        );
    });

    it('always prompts a full close and lets the next position prompt again', () => {
        const prompted = new Set<string>();
        shouldPromptPerpsClose(prompted, address, { coin: 'ETH', side: 'long', fullyClosed: false });
        expect(shouldPromptPerpsClose(prompted, address, { coin: 'ETH', side: 'long', fullyClosed: true })).toBe(true);
        expect(shouldPromptPerpsClose(prompted, address, { coin: 'ETH', side: 'long', fullyClosed: false })).toBe(true);
    });

    it('prompts again after the position is added to', () => {
        const prompted = new Set<string>();
        shouldPromptPerpsClose(prompted, address, { coin: 'ETH', side: 'long', fullyClosed: false });
        resetPerpsClosePrompt(prompted, address, { coin: 'ETH', side: 'long' });
        expect(shouldPromptPerpsClose(prompted, address, { coin: 'ETH', side: 'long', fullyClosed: false })).toBe(true);
    });
});

describe('rememberPerpsPromptKey', () => {
    it('keeps the newest keys up to the limit', () => {
        const keys = new Set<string>();
        for (const key of ['a', 'b', 'c', 'a', 'd']) rememberPerpsPromptKey(keys, key, 3);
        expect([...keys]).toEqual(['c', 'a', 'd']);
    });
});
