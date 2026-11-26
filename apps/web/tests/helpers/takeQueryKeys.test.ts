import { partialMatchKey } from '@tanstack/react-query';
import { describe, expect, test } from 'vitest';

import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';

describe('takeQueryKeys', () => {
    test('every Takes list sits under the prefix a publish invalidates', () => {
        for (const key of [
            takeQueryKeys.surface('perps:BTC'),
            takeQueryKeys.surface('token:pepe:all'),
            takeQueryKeys.discover(),
            takeQueryKeys.following('scope-1'),
            takeQueryKeys.author('0xabc'),
        ]) {
            expect(partialMatchKey(key, takeQueryKeys.lists())).toBe(true);
        }
    });

    test('a surface scope cannot collide with a feed key', () => {
        expect(partialMatchKey(takeQueryKeys.surface('feed'), takeQueryKeys.discover())).toBe(false);
    });

    test('reply lists sit under their own prefix, apart from the lists', () => {
        expect(partialMatchKey(takeQueryKeys.repliesOf('0x01'), takeQueryKeys.replies())).toBe(true);
        expect(partialMatchKey(takeQueryKeys.repliesOf('0x01'), takeQueryKeys.lists())).toBe(false);
    });

    test('the prediction reply position keys sit under their invalidation prefixes', () => {
        expect(
            partialMatchKey(
                takeQueryKeys.predictionReplyPositionWalletsOf('polymarket', '1,2', 'uid'),
                takeQueryKeys.predictionReplyPositionWallets(),
            ),
        ).toBe(true);
        expect(
            partialMatchKey(
                takeQueryKeys.predictionReplyPositionOf('slug', '0xproxy'),
                takeQueryKeys.predictionReplyPosition(),
            ),
        ).toBe(true);
    });
});
