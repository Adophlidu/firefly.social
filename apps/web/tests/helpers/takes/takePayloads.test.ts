import { MetadataAttributeType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { resolveLtp1TokenAsset } from '#/helpers/ltp1/assets.js';
import { buildLtp1PerpsTags, ltp1PerpsEntityTag, ltp1PerpsEnvelope } from '#/helpers/ltp1/producers/perps.js';
import { buildLtp1TokenTags } from '#/helpers/ltp1/producers/token.js';
import {
    LTP1_CONTEXT_ATTRIBUTE_KEY,
    LTP1_MAX_TAG_BYTES,
    LTP1_ROOT_TAG,
    ltp1AssetDigestTag,
} from '#/helpers/ltp1/protocol.js';
import {
    fireflyPositionAttribute,
    type Ltp1PerpsPosition,
    type Ltp1TokenPosition,
} from '#/helpers/takes/fireflyPosition.js';
import { buildLtp1PerpsTakePayload, buildLtp1TokenTakePayload } from '#/helpers/takes/takePayloads.js';

const PEPE_ADDRESS = '0x6982508145454ce325ddbe47a25d4ec3d2311933';

/** `crypto.subtle` is async, so byte lengths are asserted through TextEncoder here. */
const utf8Bytes = (text: string) => new TextEncoder().encode(text).length;

describe('compose payloads', () => {
    const perps: Ltp1PerpsPosition = {
        schema: 1,
        kind: 'perps',
        coin: 'BTC',
        leverage: 40,
        side: 'long',
        usdValue: 50000,
    };
    const token: Ltp1TokenPosition = { schema: 1, kind: 'token', symbol: 'PEPE', amount: 12.5, usdValue: 0.05 };
    const pepeAsset = resolveLtp1TokenAsset({
        token: {
            id: 'pepe',
            name: 'Pepe',
            symbol: 'PEPE',
            chainId: 1,
            address: PEPE_ADDRESS,
            platform_info: [
                { chain_name: 'ethereum', token_address: PEPE_ADDRESS, decimals: 18, swap: 1, chain_id: 1 },
            ],
        },
    })!;

    test('perps payload: tag set + ltp1.context envelope + firefly.position snapshot', async () => {
        const entityTag = await ltp1PerpsEntityTag(0);
        const payload = buildLtp1PerpsTakePayload({ coin: 'BTC', assetIndex: 0, position: perps, entityTag });
        expect(payload.takeTags).toEqual(await buildLtp1PerpsTags(0, 'BTC'));
        expect(payload.takeAttributes).toEqual([
            {
                key: LTP1_CONTEXT_ATTRIBUTE_KEY,
                type: MetadataAttributeType.JSON,
                value: JSON.stringify(ltp1PerpsEnvelope({ coin: 'BTC', assetIndex: 0 })),
            },
            fireflyPositionAttribute(perps),
        ]);
        // the envelope attribute re-parses into the exact spec layout
        expect(JSON.parse(payload.takeAttributes![0].value)).toEqual(ltp1PerpsEnvelope({ coin: 'BTC', assetIndex: 0 }));
    });

    test('perps payload without a position carries the context attribute only', async () => {
        const payload = buildLtp1PerpsTakePayload({
            coin: 'BTC',
            assetIndex: 0,
            position: null,
            entityTag: await ltp1PerpsEntityTag(0),
        });
        expect(payload.takeAttributes).toHaveLength(1);
        expect(payload.takeAttributes![0].key).toBe(LTP1_CONTEXT_ATTRIBUTE_KEY);
    });

    test('token payload with a pre-computed digest stays sync-shaped and complete', async () => {
        const digestTag = await ltp1AssetDigestTag(pepeAsset.assetId);
        const payload = await buildLtp1TokenTakePayload({ asset: pepeAsset, position: token, digestTag });
        expect(payload.takeTags).toEqual(buildLtp1TokenTags(pepeAsset, digestTag));
        expect(payload.takeAttributes).toHaveLength(2);
        expect(payload.takeAttributes![0].key).toBe(LTP1_CONTEXT_ATTRIBUTE_KEY);
        expect(payload.takeAttributes![1]).toEqual(fireflyPositionAttribute(token));
    });

    test('token payload computes the same digest when it is not supplied', async () => {
        const digestTag = await ltp1AssetDigestTag(pepeAsset.assetId);
        expect(await buildLtp1TokenTakePayload({ asset: pepeAsset })).toEqual(
            await buildLtp1TokenTakePayload({ asset: pepeAsset, digestTag }),
        );
    });

    test('every produced tag stays within the ≤20 count / ≤50-byte limits', async () => {
        const tokenPayload = await buildLtp1TokenTakePayload({ asset: pepeAsset });
        for (const tags of [
            buildLtp1PerpsTakePayload({ coin: 'HYPE', assetIndex: 3, entityTag: await ltp1PerpsEntityTag(3) }).takeTags,
            tokenPayload.takeTags,
        ]) {
            expect(new Set(tags).size).toBe(tags.length);
            expect(tags.length).toBeLessThanOrEqual(20);
            for (const tag of tags) expect(utf8Bytes(tag)).toBeLessThanOrEqual(LTP1_MAX_TAG_BYTES);
            expect(tags).toContain(LTP1_ROOT_TAG);
        }
    });
});
