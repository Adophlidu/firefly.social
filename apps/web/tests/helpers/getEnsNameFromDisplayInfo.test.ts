import { WatchType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { getEnsNameFromDisplayInfo } from '#/helpers/getEnsNameFromDisplayInfo.js';
import type { FireflyDisplayInfo } from '#/providers/types/Firefly.js';

function createDisplayInfo(overrides: Partial<FireflyDisplayInfo> = {}): FireflyDisplayInfo {
    return {
        id: null,
        handle: null,
        name: null,
        avatar: null,
        type: WatchType.Wallet,
        socialId: null,
        walletAddress: null,
        ...overrides,
    };
}

describe('getEnsNameFromDisplayInfo', () => {
    test('returns ENS or wallet domain handles when displayInfo is a wallet', () => {
        expect(getEnsNameFromDisplayInfo({ displayInfo: createDisplayInfo({ handle: 'vitalik.eth' }) })).toBe(
            'vitalik.eth',
        );
        expect(getEnsNameFromDisplayInfo({ displayInfo: createDisplayInfo({ handle: 'alice.base.eth' }) })).toBe(
            'alice.base.eth',
        );
        expect(getEnsNameFromDisplayInfo({ displayInfo: createDisplayInfo({ handle: 'trader.sol' }) })).toBe(
            'trader.sol',
        );
    });

    test('returns undefined when handle is a raw wallet address', () => {
        expect(
            getEnsNameFromDisplayInfo({
                displayInfo: createDisplayInfo({ handle: '0x1e2410217c2071046194372edfd12540b9308029' }),
            }),
        ).toBeUndefined();
        expect(
            getEnsNameFromDisplayInfo({
                displayInfo: createDisplayInfo({ handle: '0x1E2410217c2071046194372edfd12540b9308029' }),
            }),
        ).toBeUndefined();
        expect(
            getEnsNameFromDisplayInfo({
                displayInfo: createDisplayInfo({ handle: 'So11111111111111111111111111111111111111112' }),
            }),
        ).toBeUndefined();
        expect(
            getEnsNameFromDisplayInfo({
                displayInfo: createDisplayInfo({ handle: 'so11111111111111111111111111111111111111112' }),
            }),
        ).toBeUndefined();
    });

    test('returns undefined for non-wallet identities or empty handles', () => {
        expect(
            getEnsNameFromDisplayInfo({
                displayInfo: createDisplayInfo({ type: WatchType.Twitter, handle: 'vitalik.eth' }),
            }),
        ).toBeUndefined();
        expect(getEnsNameFromDisplayInfo({ displayInfo: createDisplayInfo({ handle: '   ' }) })).toBeUndefined();
        expect(getEnsNameFromDisplayInfo({})).toBeUndefined();
    });
});
