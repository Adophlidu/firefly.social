import { describe, expect, test } from 'vitest';

import { FireflyApiDataError } from '#/constants/error.js';
import {
    findGachaPullEventError,
    GachaPullResultError,
    GachaPullSessionError,
    getGachaPullPermitFundTxHash,
    getGachaStreamEventError,
    isGachaCompleteEvent,
    normalizeGachaDraw,
    parseGachaPullEvents,
} from '#/helpers/cards/parseGachaPullEvents.js';

import {
    V2_PERMIT_FUND_TX_HASH,
    V2_STAGE_EVENTS,
    v2Draw,
    v2DrawsResolvedEvent,
    v2PullEvents,
} from '@tests/fixtures/gachaPullStream.js';

const progress = { event: 'progress', data: { stage: 'GACHA_V3_OPEN_PACK' } };

describe('isGachaCompleteEvent', () => {
    test.each([
        [{ event: 'complete', data: {} }, true],
        [{ event: 'message', data: { status: 'complete' } }, true],
        [{ event: 'message', data: { data: { status: 'complete' } } }, true],
        [progress, false],
        [{ event: 'message', data: 'complete' }, false],
        [{ event: 'draws_resolved', data: {} }, true],
        [{ event: 'message', data: { status: 'RESOLVED' } }, true],
        [{ event: 'message', data: { event: 'draws_resolved', data: { draws: [] } } }, true],
        [{ event: 'payment_confirmed', data: { permitFundTxHash: '0x1' } }, false],
        [{ event: 'GACHA_V3_DRAW_RESOLVED', data: {} }, true],
        [{ event: 'GACHA_V3_OPEN_PACK', data: {} }, false],
    ])('%j -> %s', (event, expected) => {
        expect(isGachaCompleteEvent(event)).toBe(expected);
    });
});

describe('getGachaPullPermitFundTxHash', () => {
    test('reads the hash of `payment_confirmed` and later events', () => {
        expect(getGachaPullPermitFundTxHash(V2_STAGE_EVENTS.slice(0, 3))).toBeNull();
        expect(getGachaPullPermitFundTxHash(V2_STAGE_EVENTS)).toBe(V2_PERMIT_FUND_TX_HASH);
        expect(getGachaPullPermitFundTxHash([v2DrawsResolvedEvent([v2Draw('1')])])).toBe(V2_PERMIT_FUND_TX_HASH);
    });
});

describe('findGachaPullEventError', () => {
    test('returns the last error event of a session', () => {
        expect(findGachaPullEventError(V2_STAGE_EVENTS)).toBeNull();
        const error = findGachaPullEventError([
            ...V2_STAGE_EVENTS,
            { event: 'pull_failed', data: { code: 'GACHA_STREAM_FAILED', message: 'Pull failed' } },
        ]);
        expect(error?.dataCode).toBe('GACHA_STREAM_FAILED');
    });
});

describe('GachaPullSessionError', () => {
    test('uses the reason as data code without an upstream error', () => {
        const error = new GachaPullSessionError('incomplete_stream');
        expect(error).toBeInstanceOf(FireflyApiDataError);
        expect(error.dataCode).toBe('incomplete_stream');
        expect(error.isPending).toBe(true);
    });

    test('takes message and data code from the upstream error event', () => {
        const cause = new FireflyApiDataError('Unable to fund the pull.', undefined, {
            code: 'INSUFFICIENT_ALLOWANCE',
        });
        const error = new GachaPullSessionError('pull_failed', cause);
        expect(error.message).toBe('Unable to fund the pull.');
        expect(error.dataCode).toBe('INSUFFICIENT_ALLOWANCE');
        expect(error.isPending).toBe(false);
    });

    test.each([
        ['submission_unknown', true],
        ['incomplete_stream', true],
        ['session_timeout', true],
        ['failed', false],
        ['INSUFFICIENT_USDT_AMOUNT', false],
    ])('%s pending: %s', (reason, pending) => {
        expect(new GachaPullSessionError(reason).isPending).toBe(pending);
    });
});

describe('normalizeGachaDraw', () => {
    test('flattens collectible fields and aliases', () => {
        expect(
            normalizeGachaDraw({
                checkoutId: 'c1',
                collectible: { name: 'Pikachu', itemId: '025', imageUrl: 'https://img', tokenId: 7, tier: 'S' },
            }),
        ).toEqual({
            tokenId: '7',
            checkoutId: 'c1',
            settlementId: null,
            name: 'Pikachu',
            cardNumber: '025',
            setName: null,
            tier: 'S',
            frontImageUrl: 'https://img',
            backImageUrl: null,
        });
    });

    test('prefers cardName / cardNumber / frontImageUrl', () => {
        const draw = normalizeGachaDraw({
            cardName: 'Mew',
            name: 'ignored',
            cardNumber: '151',
            itemId: 'ignored',
            frontImageUrl: 'front',
            imageUrl: 'ignored',
        });
        expect(draw).toMatchObject({ name: 'Mew', cardNumber: '151', frontImageUrl: 'front' });
    });

    test('rejects non-objects', () => {
        expect(normalizeGachaDraw(null)).toBeNull();
        expect(normalizeGachaDraw('x')).toBeNull();
    });
});

describe('getGachaStreamEventError', () => {
    test('treats the v2 `pull_failed` event as a rejection carrying the upstream code', () => {
        const error = getGachaStreamEventError({
            event: 'pull_failed',
            data: {
                buyerWalletAddress: '0xf3056a20c8d4de338c47eee4e68aa6e6212ba538',
                message: 'Unable to fund the pull.',
                code: 'INSUFFICIENT_ALLOWANCE',
                error: 'Unable to fund the pull.',
                permitFundTxHash: null,
                fundingConfirmed: false,
            },
        });
        expect(error).toBeInstanceOf(FireflyApiDataError);
        expect(error?.message).toBe('Unable to fund the pull.');
        expect((error?.data as { code?: string } | undefined)?.code).toBe('INSUFFICIENT_ALLOWANCE');
    });

    test('named error events carry the upstream reason', () => {
        const error = getGachaStreamEventError({
            event: 'error',
            data: { code: 'GACHA_STREAM_FAILED', message: 'Stream failed' },
        });
        expect(error).toBeInstanceOf(FireflyApiDataError);
        expect(error?.message).toBe('Stream failed');
        expect(error?.dataCode).toBe('GACHA_STREAM_FAILED');
    });

    test('status error and non-zero numeric codes are errors', () => {
        expect(getGachaStreamEventError({ event: 'message', data: { status: 'error' } })).not.toBeNull();
        const error = getGachaStreamEventError({
            event: 'message',
            data: { code: 2697, error: ['INSUFFICIENT_USDT_AMOUNT'], data: { code: 'INSUFFICIENT_USDT_AMOUNT' } },
        });
        expect(error?.code).toBe(2697);
        expect(error?.dataCode).toBe('INSUFFICIENT_USDT_AMOUNT');
    });

    test('progress and success events are not errors', () => {
        expect(getGachaStreamEventError(progress)).toBeNull();
        expect(getGachaStreamEventError({ event: 'message', data: { code: 0, status: 'complete' } })).toBeNull();
        for (const event of v2PullEvents([v2Draw('1')])) expect(getGachaStreamEventError(event)).toBeNull();
    });
});

describe('parseGachaPullEvents', () => {
    test('collects draws, tx hashes and checkout id from complete events', () => {
        const result = parseGachaPullEvents(
            [
                progress,
                {
                    event: 'message',
                    data: {
                        status: 'complete',
                        checkoutId: 'checkout-1',
                        txHashes: ['0xa'],
                        draws: [
                            { checkoutId: 'c1', collectible: { cardName: 'A', tokenId: '1' } },
                            { checkoutId: 'c2', collectible: { cardName: 'B', tokenId: '2' } },
                        ],
                    },
                },
            ],
            2,
        );

        expect(result.draws.map((draw) => draw.name)).toEqual(['A', 'B']);
        expect(result.txHashes).toEqual(['0xa']);
        expect(result.checkoutId).toBe('checkout-1');
    });

    test('dedupes draws repeated across complete events', () => {
        const complete = {
            event: 'complete',
            data: { data: { status: 'complete', txHashes: ['0xa'], draws: [{ tokenId: '1', name: 'A' }] } },
        };
        const result = parseGachaPullEvents([complete, complete], 1);
        expect(result.draws).toHaveLength(1);
        expect(result.txHashes).toEqual(['0xa']);
    });

    test('throws `missing` when no draws arrived', () => {
        expect(() => parseGachaPullEvents([progress], 1)).toThrowError(expect.objectContaining({ reason: 'missing' }));
    });

    test('throws `count` when the draw count differs from the quantity', () => {
        let error: unknown;
        try {
            parseGachaPullEvents([{ event: 'complete', data: { draws: [{ tokenId: '1' }] } }], 5);
        } catch (err) {
            error = err;
        }
        expect(error).toBeInstanceOf(GachaPullResultError);
        expect((error as GachaPullResultError).reason).toBe('count');
    });

    test('reads the events of a full v2 pull: draws from `draws_resolved`, the permitFundTxHash as tx hash', () => {
        const result = parseGachaPullEvents(v2PullEvents([v2Draw('6664', 'C'), v2Draw('6665', 'A')]), 2);

        expect(result.draws).toEqual([
            {
                tokenId: '6664',
                checkoutId: null,
                settlementId: '0xsettle-6664',
                name: 'Card 6664',
                cardNumber: null,
                setName: null,
                tier: 'C',
                frontImageUrl: 'https://x/6664.png',
                backImageUrl: null,
            },
            expect.objectContaining({ tokenId: '6665', settlementId: '0xsettle-6665', tier: 'A' }),
        ]);
        expect(result.txHashes).toEqual([V2_PERMIT_FUND_TX_HASH]);
        expect(result.checkoutId).toBeNull();
    });

    test('v2 events that stop after `payment_confirmed` have no draws', () => {
        expect(() => parseGachaPullEvents(V2_STAGE_EVENTS, 1)).toThrowError(
            expect.objectContaining({ reason: 'missing' }),
        );
    });

    test('reads the draws of a v3 `GACHA_V3_DRAW_RESOLVED` event', () => {
        const result = parseGachaPullEvents(
            [
                { event: 'GACHA_V3_OPEN_PACK', data: {} },
                { event: 'GACHA_V3_DRAW_RESOLVED', data: { draws: [v2Draw('77', 'A')] } },
            ],
            1,
        );
        expect(result.draws).toEqual([expect.objectContaining({ tokenId: '77', name: 'Card 77', tier: 'A' })]);
    });

    test('`pull_failed` stays an error', () => {
        const error = getGachaStreamEventError({
            event: 'pull_failed',
            data: {
                code: 'GACHA_STREAM_FAILED',
                error: 'x',
                message: 'Pull failed',
                permitFundTxHash: '0x1',
                fundingConfirmed: true,
            },
        });
        expect(error).toBeInstanceOf(FireflyApiDataError);
        expect(error?.dataCode).toBe('GACHA_STREAM_FAILED');
    });
});
