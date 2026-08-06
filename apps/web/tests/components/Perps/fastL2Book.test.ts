import { deflateSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';

import { FastL2Book, type FastL2Frame } from '#/components/Perps/fastL2Book.js';

const snapshot: FastL2Frame = {
    s: {
        coin: 'BTC',
        time: 100,
        levels: [
            [
                { px: '100', sz: '2', n: 1 },
                { px: '99', sz: '1', n: 1 },
            ],
            [
                { px: '101', sz: '3', n: 2 },
                { px: '102', sz: '4', n: 1 },
            ],
        ],
    },
};

function encodeCompressedFrame(value: unknown): FastL2Frame {
    const compressed = deflateSync(strToU8(JSON.stringify(value)));
    return { c: Buffer.from(compressed).toString('base64') };
}

describe('FastL2Book', () => {
    it('builds from a snapshot and applies updates and indexed removals', () => {
        const book = new FastL2Book('BTC');
        expect(book.apply(snapshot)).toEqual(snapshot.s);

        expect(
            book.apply({
                u: {
                    c: 'BTC',
                    t: 101,
                    l: [[{ p: '100', s: '5' }], [{ p: '100.5', s: '1' }]],
                    r: [[1], [1]],
                },
            }),
        ).toEqual({
            coin: 'BTC',
            time: 101,
            levels: [
                [{ px: '100', sz: '5', n: 0 }],
                [
                    { px: '100.5', sz: '1', n: 0 },
                    { px: '101', sz: '3', n: 2 },
                ],
            ],
        });
    });

    it('decodes compressed update frames', () => {
        const book = new FastL2Book('BTC');
        book.apply(snapshot);

        const next = book.apply(
            encodeCompressedFrame({ c: 'BTC', t: 101, l: [[{ p: '98', s: '7' }], []], r: [[], []] }),
        );
        expect(next?.levels[0].at(-1)).toEqual({ px: '98', sz: '7', n: 0 });
    });

    it('ignores updates until the initial snapshot arrives', () => {
        const book = new FastL2Book('BTC');
        expect(book.apply({ u: { c: 'BTC', t: 101, l: [[], []], r: [[], []] } })).toBeNull();
    });

    it('rejects stale and invalid books', () => {
        const book = new FastL2Book('BTC');
        book.apply(snapshot);
        expect(() => book.apply({ u: { c: 'ETH', t: 101, l: [[], []], r: [[], []] } })).toThrow();
        expect(() => book.apply({ u: { c: 'BTC', t: 99, l: [[], []], r: [[], []] } })).toThrow();
        expect(() =>
            new FastL2Book('BTC').apply({
                s: {
                    coin: 'BTC',
                    time: 100,
                    levels: [[{ px: '101', sz: '1', n: 1 }], [{ px: '100', sz: '1', n: 1 }]],
                },
            }),
        ).toThrow();
    });
});
