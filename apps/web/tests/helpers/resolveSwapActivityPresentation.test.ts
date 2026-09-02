import { describe, expect, test } from 'vitest';

import {
    getSafeSwapDisplayLabel,
    getSwapTokenAddress,
    getSwapTokenIdentity,
    resolveRenderableSwapActivityPresentation,
    resolveSwapActivityPresentation,
} from '#/helpers/resolveSwapActivityPresentation.js';
import type { SwapActivity, SwapToken, SwapTradeType } from '#/providers/types/Firefly.js';

function createToken(address: string, symbol: string): SwapToken {
    return {
        address,
        symbol,
        name: symbol,
        logo: '',
        amount_str: '1000000',
        amount_num: '1',
        amount_usd: '10',
        decimal: 6,
        price: '10',
        history_price: '9',
        price_change_24h: '1.5',
    };
}

const FROM_TOKEN = createToken('0xFrom', 'FROM');
const TO_TOKEN = createToken('0xTo', 'TO');
const TARGET_TOKEN = createToken('0xTarget', 'TARGET');

function createActivity(overrides: Partial<SwapActivity> = {}): SwapActivity {
    return {
        owner: '0x1111111111111111111111111111111111111111',
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: '0xhash',
        router_address: '',
        dex_name: 'Uniswap',
        dex_logo: '',
        timestamp: '1',
        block_number: '1',
        from_token: FROM_TOKEN,
        to_token: TO_TOKEN,
        type: 'buy',
        target_token: TARGET_TOKEN,
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        to_chain_id: 42161,
        followingSources: [],
        ...overrides,
    };
}

describe('resolveSwapActivityPresentation feed surface', () => {
    test.each([
        ['buy', 42161, 'target'],
        ['sell', 1, 'target'],
        ['swap', 42161, 'both'],
    ] as const)('resolves a current %s presentation', (type, targetChainId, cardMode) => {
        expect(resolveSwapActivityPresentation(createActivity({ type }))).toEqual({
            kind: type,
            isLegacy: false,
            targetToken: TARGET_TOKEN,
            targetChainId,
            cardMode,
            showTrade: true,
        });
    });

    test('uses feed defaults when options are omitted', () => {
        expect(resolveSwapActivityPresentation(createActivity())).toMatchObject({
            kind: 'buy',
            cardMode: 'target',
            showTrade: true,
        });
    });

    test.each([undefined, null, 'BUY', 'trade'] as const)(
        'falls back to the complete legacy presentation for type %s',
        (type) => {
            expect(
                resolveSwapActivityPresentation(
                    createActivity({ type: type as unknown as SwapTradeType | null | undefined }),
                ),
            ).toEqual({
                kind: 'swap',
                isLegacy: true,
                targetChainId: 42161,
                cardMode: 'both',
                showTrade: true,
            });
        },
    );

    test.each([undefined, null] as const)('uses the legacy presentation when target_token is %s', (targetToken) => {
        expect(resolveSwapActivityPresentation(createActivity({ target_token: targetToken }))).toEqual({
            kind: 'swap',
            isLegacy: true,
            targetChainId: 42161,
            cardMode: 'both',
            showTrade: true,
        });
    });

    test('treats a target token without a usable identity as missing', () => {
        expect(resolveSwapActivityPresentation(createActivity({ target_token: createToken('', '') }))).toEqual({
            kind: 'swap',
            isLegacy: true,
            targetChainId: 42161,
            cardMode: 'both',
            showTrade: true,
        });
    });

    test('forces cross-chain activities to bridge while retaining a valid current response', () => {
        expect(
            resolveSwapActivityPresentation(
                createActivity({
                    type: 'sell',
                    is_cross_chain: true,
                }),
            ),
        ).toEqual({
            kind: 'bridge',
            isLegacy: false,
            targetToken: TARGET_TOKEN,
            targetChainId: 42161,
            cardMode: 'both',
            showTrade: true,
        });
    });

    test('keeps an incomplete cross-chain activity in the legacy bridge presentation', () => {
        expect(
            resolveSwapActivityPresentation(
                createActivity({
                    type: null,
                    is_cross_chain: true,
                }),
            ),
        ).toEqual({
            kind: 'bridge',
            isLegacy: true,
            targetChainId: 42161,
            cardMode: 'both',
            showTrade: true,
        });
    });
});

describe('resolveSwapActivityPresentation detail surface', () => {
    test.each([
        ['buy', 42161],
        ['sell', 1],
        ['swap', 42161],
    ] as const)('always uses both cards for a current %s activity', (type, targetChainId) => {
        expect(resolveSwapActivityPresentation(createActivity({ type }), { surface: 'detail' })).toEqual({
            kind: type,
            isLegacy: false,
            targetToken: TARGET_TOKEN,
            targetChainId,
            cardMode: 'both',
            showTrade: true,
        });
    });

    test('uses both cards and preserves the trade action for a legacy activity', () => {
        expect(
            resolveSwapActivityPresentation(createActivity({ target_token: null }), {
                surface: 'detail',
            }),
        ).toEqual({
            kind: 'swap',
            isLegacy: true,
            targetChainId: 42161,
            cardMode: 'both',
            showTrade: true,
        });
    });

    test('forces a cross-chain detail to bridge', () => {
        expect(
            resolveSwapActivityPresentation(createActivity({ is_cross_chain: true }), {
                surface: 'detail',
            }),
        ).toMatchObject({
            kind: 'bridge',
            cardMode: 'both',
            showTrade: true,
        });
    });
});

describe('resolveSwapActivityPresentation token surface', () => {
    test('matches the from token first, case-insensitively, and ignores API classification', () => {
        const sharedAddress = '0xAbCd';
        const activity = createActivity({
            type: 'buy',
            is_cross_chain: true,
            from_token: createToken(sharedAddress, 'FROM'),
            to_token: createToken(sharedAddress.toLowerCase(), 'TO'),
            to_chain_id: 1,
        });

        expect(
            resolveSwapActivityPresentation(activity, {
                surface: 'token',
                chainId: 1,
                tokenAddress: sharedAddress.toUpperCase(),
            }),
        ).toEqual({
            kind: 'sell',
            isLegacy: false,
            targetToken: TARGET_TOKEN,
            targetChainId: 1,
            cardMode: 'target',
            showTrade: false,
        });
    });

    test('matches the to token on the destination chain and ignores API classification', () => {
        expect(
            resolveSwapActivityPresentation(createActivity({ type: 'sell', is_cross_chain: true }), {
                surface: 'token',
                chainId: 42161,
                tokenAddress: '0XTO',
            }),
        ).toEqual({
            kind: 'buy',
            isLegacy: false,
            targetToken: TARGET_TOKEN,
            targetChainId: 42161,
            cardMode: 'target',
            showTrade: false,
        });
    });

    test('falls through to a matching to token when the from-token chain does not match', () => {
        const sharedAddress = '0xShared';
        expect(
            resolveSwapActivityPresentation(
                createActivity({
                    from_token: createToken(sharedAddress, 'FROM'),
                    to_token: createToken(sharedAddress, 'TO'),
                }),
                {
                    surface: 'token',
                    chainId: 42161,
                    tokenAddress: sharedAddress,
                },
            ),
        ).toMatchObject({
            kind: 'buy',
            targetChainId: 42161,
        });
    });

    test('uses the source chain for a same-chain to-token match when to_chain_id is absent', () => {
        expect(
            resolveSwapActivityPresentation(createActivity({ to_chain_id: undefined }), {
                surface: 'token',
                chainId: 1,
                tokenAddress: TO_TOKEN.address,
            }),
        ).toMatchObject({
            kind: 'buy',
            targetChainId: 1,
        });
    });

    test.each([undefined, null] as const)('uses no card when target_token is %s', (targetToken) => {
        expect(
            resolveSwapActivityPresentation(createActivity({ target_token: targetToken }), {
                surface: 'token',
                chainId: 1,
                tokenAddress: FROM_TOKEN.address,
            }),
        ).toEqual({
            kind: 'sell',
            isLegacy: false,
            targetChainId: 1,
            cardMode: 'none',
            showTrade: false,
        });
    });

    test('uses no card when the target token has no usable identity', () => {
        expect(
            resolveSwapActivityPresentation(createActivity({ target_token: createToken('', '') }), {
                surface: 'token',
                chainId: 1,
                tokenAddress: FROM_TOKEN.address,
            }),
        ).toEqual({
            kind: 'sell',
            isLegacy: false,
            targetChainId: 1,
            cardMode: 'none',
            showTrade: false,
        });
    });

    test.each([
        ['different address', createActivity(), 1, '0xOther'],
        ['from-token chain mismatch', createActivity(), 42161, FROM_TOKEN.address],
        ['to-token chain mismatch', createActivity(), 1, TO_TOKEN.address],
        ['missing chain', createActivity(), undefined, FROM_TOKEN.address],
        ['missing address', createActivity(), 1, undefined],
        ['empty address', createActivity(), 1, ''],
        ['missing tokens', createActivity({ from_token: null, to_token: null }), 1, FROM_TOKEN.address],
    ] as const)('returns null for %s', (_name, activity, chainId, tokenAddress) => {
        expect(
            resolveSwapActivityPresentation(activity, {
                surface: 'token',
                chainId,
                tokenAddress,
            }),
        ).toBeNull();
    });
});

describe('getSafeSwapDisplayLabel', () => {
    test.each([undefined, null, '', '   '] as const)('returns null for an empty value %s', (value) => {
        expect(getSafeSwapDisplayLabel(value)).toBeNull();
    });

    test.each(['0x123abc', '0XABCDEF', '  0xAbCd1234  '] as const)(
        'returns null for a hexadecimal address %s',
        (value) => {
            expect(getSafeSwapDisplayLabel(value)).toBeNull();
        },
    );

    test.each([
        ['  Uniswap  ', 'Uniswap'],
        ['USDC', 'USDC'],
        ['0xToken', '0xToken'],
    ] as const)('returns a trimmed display label for %s', (value, expected) => {
        expect(getSafeSwapDisplayLabel(value)).toBe(expected);
    });
});

describe('getSwapTokenIdentity', () => {
    test.each(['', '   '] as const)('returns null when the token address is %j and its symbol is blank', (address) => {
        expect(getSwapTokenIdentity(createToken(address, ''))).toBeNull();
    });

    test('prefers a displayable symbol over the token address', () => {
        expect(getSwapTokenIdentity(createToken('0xToken', ' TOKEN '))).toBe('TOKEN');
    });

    test('falls back to a normalized token address', () => {
        expect(getSwapTokenIdentity(createToken('  0xToken  ', ''))).toBe('0xToken');
    });

    test('rejects a non-string token address from an external response', () => {
        const token = { ...createToken('', ''), address: null } as unknown as SwapToken;

        expect(getSwapTokenAddress(token)).toBe('');
        expect(getSwapTokenIdentity(token)).toBeNull();
    });
});

describe('resolveRenderableSwapActivityPresentation', () => {
    test('returns null when neither card in a swap has a usable token identity', () => {
        const invalidToken = createToken('', '');

        expect(
            resolveRenderableSwapActivityPresentation(
                createActivity({ type: 'swap', from_token: invalidToken, to_token: invalidToken }),
            ),
        ).toBeNull();
    });

    test('keeps a swap when one token card still has a usable identity', () => {
        expect(
            resolveRenderableSwapActivityPresentation(
                createActivity({ type: 'swap', from_token: createToken('', '') }),
            ),
        ).toMatchObject({ cardMode: 'both' });
    });

    test('falls back to both cards when the target token has no usable identity', () => {
        expect(
            resolveRenderableSwapActivityPresentation(
                createActivity({ type: 'buy', target_token: createToken('', '') }),
            ),
        ).toMatchObject({ kind: 'swap', isLegacy: true, cardMode: 'both' });
    });
});
