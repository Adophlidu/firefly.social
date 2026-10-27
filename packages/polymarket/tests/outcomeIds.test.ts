import { describe, expect, it } from 'vitest';

import { getPolymarketOutcomeIds } from '../src/outcomeIds.js';

// Real ids from Gamma (2026-10-27): v1 market nba-mem-uta-2026-10-26 and v2 market polyv2bkbsl-ban-bah-2026-10-31.
const V1_CLOB_IDS = [
    '87411393898485494164823633276195285500421712196160439659123968335348977796407',
    '23988024383994965149863858271676239596656646459569397939879023427121355858150',
];
const V1_RESERVED_POSITION_IDS = [
    '884818280759828781530523649791984742808267674397892695051441093188522082304',
    '884818280759828781530523649791984742808267674397892695051441093188522082305',
];
const V2_POSITION_IDS = [
    '496434284537833646782127667851621953528514251545071522230068564777834119168',
    '496434284537833646782127667851621953528514251545071522230068564777834119169',
];

describe('getPolymarketOutcomeIds', () => {
    it('reads clobTokenIds for a v1 market even when Gamma also sends positionIds', () => {
        expect(
            getPolymarketOutcomeIds({
                version: 'v1',
                clobTokenIds: JSON.stringify(V1_CLOB_IDS),
                positionIds: V1_RESERVED_POSITION_IDS,
            }),
        ).toEqual(V1_CLOB_IDS);
    });

    it('reads positionIds for a v2 market', () => {
        expect(
            getPolymarketOutcomeIds({
                version: 'v2',
                clobTokenIds: JSON.stringify(['stale-0', 'stale-1']),
                positionIds: V2_POSITION_IDS,
            }),
        ).toEqual(V2_POSITION_IDS);
    });

    it('does not fall back to clobTokenIds when a v2 market has no positionIds', () => {
        expect(getPolymarketOutcomeIds({ version: 'v2', clobTokenIds: JSON.stringify(V1_CLOB_IDS) })).toEqual([]);
    });

    it('treats a row without version as v1', () => {
        expect(getPolymarketOutcomeIds({ clobTokenIds: V1_CLOB_IDS, positionIds: V2_POSITION_IDS })).toEqual(
            V1_CLOB_IDS,
        );
    });

    it('accepts JSON-encoded and plain arrays and drops blanks', () => {
        expect(getPolymarketOutcomeIds({ version: 'v2', positionIds: JSON.stringify([' 1 ', '', '2']) })).toEqual([
            '1',
            '2',
        ]);
        expect(getPolymarketOutcomeIds({ version: 'v1', clobTokenIds: 'not json' })).toEqual([]);
        expect(getPolymarketOutcomeIds(undefined)).toEqual([]);
    });
});
