import { MetadataAttributeType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { isTakeCompose } from '#/helpers/isTakeCompose.js';
import { migrateComposeDraftPost } from '#/helpers/migrateComposeDraftPost.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { CompositePost } from '#/types/compose.js';

const base = { id: 'post', chars: 'My take' } as CompositePost;
const attribute: MetadataAttribute = { key: 'ltp1.context', type: MetadataAttributeType.JSON, value: '{}' };

describe('migrateComposeDraftPost', () => {
    test('reads a version 1 Take draft into takeTags / takeAttributes and the take kind', () => {
        const migrated = migrateComposeDraftPost(
            {
                ...base,
                useFireflyLensAccount: true,
                lpt1Tags: ['ltp1/type/polymarket-market'],
                lpt1Attributes: [attribute],
            },
            'compose',
        );
        expect(migrated).toEqual({
            ...base,
            useFireflyLensAccount: true,
            composeKind: 'take',
            takeTags: ['ltp1/type/polymarket-market'],
            takeAttributes: [attribute],
        });
        expect(migrated).not.toHaveProperty('lpt1Tags');
        expect(migrated).not.toHaveProperty('lpt1Attributes');
        expect(isTakeCompose(migrated)).toBe(true);
    });

    test('a version 1 reply through the Firefly Lens account becomes a Take reply', () => {
        const migrated = migrateComposeDraftPost({ ...base, useFireflyLensAccount: true, lpt1Tags: [] }, 'reply');
        expect(migrated.composeKind).toBe('take-reply');
        expect(isTakeCompose(migrated)).toBe(false);
    });

    test('keeps the current names and kind when they are already set', () => {
        const post: CompositePost = {
            ...base,
            useFireflyLensAccount: true,
            composeKind: 'take-reply',
            takeTags: ['ltp1'],
            takeAttributes: [attribute],
        };
        expect(migrateComposeDraftPost(post, 'compose')).toEqual(post);
    });

    test('an ordinary post seeded with empty carriers stays an ordinary post', () => {
        const migrated = migrateComposeDraftPost(
            { ...base, useFireflyLensAccount: false, lpt1Tags: [], lpt1Attributes: [] },
            'compose',
        );
        expect(migrated).toEqual({ ...base, useFireflyLensAccount: false, takeTags: [], takeAttributes: [] });
        expect(migrated).not.toHaveProperty('composeKind');
    });
});
