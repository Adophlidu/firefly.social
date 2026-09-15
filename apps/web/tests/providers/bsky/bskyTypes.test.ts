import type { AppBskyRichtextFacet } from '@atproto/api';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { isBsky } from '#/providers/bsky/bskyTypes.js';

describe('predefined Bsky type tests', () => {
    it('narrows by the exact wire tag, without a caller-selected result type', () => {
        const value: unknown = {
            $type: 'com.atproto.repo.applyWrites#createResult',
            uri: 'at://post',
            cid: 'post-cid',
        };
        expect(isBsky.repoWriteCreateResult(value)).toBe(true);
        if (!isBsky.repoWriteCreateResult(value)) throw new Error('Expected a create result');
        expectTypeOf(value.uri).toEqualTypeOf<string>();
        expect(value.cid).toBe('post-cid');
        expect(isBsky.feedPost(value)).toBe(false);
        expect(isBsky.repoWriteCreateResult({ $type: 'com.atproto.repo.apply.writes#createResult' })).toBe(false);
        expect(isBsky.repoWriteCreateResult(null)).toBe(false);
    });
    it('can be passed directly to array filters while preserving the facet type', () => {
        const features: AppBskyRichtextFacet.Main['features'] = [
            { $type: 'app.bsky.richtext.facet#link', uri: 'https://example.com' },
            { $type: 'app.bsky.richtext.facet#mention', did: 'did:plc:alice' },
        ];
        const links = features.filter(isBsky.richtextFacetLink);
        expect(links).toHaveLength(1);
        expectTypeOf(links[0].uri).toEqualTypeOf<string>();
        expect(links[0].uri).toBe('https://example.com');
    });
});
