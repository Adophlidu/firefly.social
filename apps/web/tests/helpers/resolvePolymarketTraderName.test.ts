import { describe, expect, test } from 'vitest';

import { resolvePolymarketTraderName } from '#/helpers/resolvePolymarketTraderName.js';

const ADDRESS = '0x2c335066FE58fe9237c3d3Dc7b275C2a034a0563';

describe('resolvePolymarketTraderName', () => {
    test('prefers the Firefly name, then the Polymarket name, then ENS', () => {
        const displayInfo = { fireflyName: 'firefly', ensHandle: 'alice.eth' };
        expect(resolvePolymarketTraderName({ displayInfo, polymarketUserName: 'poly' })).toBe('firefly');
        expect(
            resolvePolymarketTraderName({ displayInfo: { ensHandle: 'alice.eth' }, polymarketUserName: 'poly' }),
        ).toBe('poly');
        expect(resolvePolymarketTraderName({ displayInfo: { ensHandle: 'alice.eth' } })).toBe('alice.eth');
    });

    test.each([ADDRESS, `${ADDRESS}-1759935795465`])('skips the generated name %s', (polymarketUserName) => {
        expect(resolvePolymarketTraderName({ polymarketUserName })).toBeUndefined();
        expect(resolvePolymarketTraderName({ polymarketUserName, displayInfo: { ensHandle: 'alice.eth' } })).toBe(
            'alice.eth',
        );
    });

    test('keeps a chosen name that only starts like an address', () => {
        expect(resolvePolymarketTraderName({ polymarketUserName: '0xAlice' })).toBe('0xAlice');
    });
});
