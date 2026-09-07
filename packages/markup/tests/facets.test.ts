import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { detectEntities } from '#/detectEntities.js';
import { bskyFacetsToEntityFacets, type BskyRichTextFacet } from '#/facets.js';
import { parsePlaintext } from '#/parsePlaintext.js';

/** byte offset of a substring in `text` (UTF-8), for building fixtures. */
const byteOffset = (text: string, sub: string) => new TextEncoder().encode(text.slice(0, text.indexOf(sub))).length;

function mentionFacet(text: string, sub: string, did: string): BskyRichTextFacet {
    const byteStart = byteOffset(text, sub);
    return {
        index: { byteStart, byteEnd: byteStart + new TextEncoder().encode(sub).length },
        features: [{ $type: 'app.bsky.richtext.facet#mention', did }],
    };
}

function linkFacet(text: string, sub: string, uri: string): BskyRichTextFacet {
    const byteStart = byteOffset(text, sub);
    return {
        index: { byteStart, byteEnd: byteStart + new TextEncoder().encode(sub).length },
        features: [{ $type: 'app.bsky.richtext.facet#link', uri }],
    };
}

describe('bskyFacetsToEntityFacets', () => {
    it('reads the handle from the facet span and keeps the DID as profileId', () => {
        const text = 'hey @alice.bsky.social welcome';
        const facets = bskyFacetsToEntityFacets([mentionFacet(text, '@alice.bsky.social', 'did:plc:abc123')], text);
        expect(facets.mentions).toEqual([
            { handle: 'alice.bsky.social', profileId: 'did:plc:abc123', source: Source.Bsky },
        ]);
    });

    it('maps a link facet to raw text + resolved uri', () => {
        const text = 'read bsky.app/link here';
        const facets = bskyFacetsToEntityFacets([linkFacet(text, 'bsky.app/link', 'https://example.com/full')], text);
        expect(facets.links).toEqual([{ raw: 'bsky.app/link', href: 'https://example.com/full' }]);
    });

    it('honours UTF-8 byte offsets past multibyte characters', () => {
        const text = '🚀🚀 @bob.bsky.social ships';
        const facets = bskyFacetsToEntityFacets([mentionFacet(text, '@bob.bsky.social', 'did:plc:bob')], text);
        expect(facets.mentions?.[0]?.handle).toBe('bob.bsky.social');
    });

    it('ignores #tag facets and returns {} for an empty list', () => {
        const text = 'gm #cats';
        const start = byteOffset(text, '#cats');
        const tagged = bskyFacetsToEntityFacets(
            [
                {
                    index: { byteStart: start, byteEnd: start + 5 },
                    features: [{ $type: 'app.bsky.richtext.facet#tag', tag: 'cats' }],
                },
            ],
            text,
        );
        expect(tagged).toEqual({});
        expect(bskyFacetsToEntityFacets([], text)).toEqual({});
    });

    it('feeds detectEntities so a Bsky mention resolves without the regex', () => {
        const text = 'welcome @alice.bsky.social';
        const doc = detectEntities(parsePlaintext(text), {
            source: Source.Bsky,
            facets: bskyFacetsToEntityFacets([mentionFacet(text, '@alice.bsky.social', 'did:plc:xyz')], text),
        });
        const mention = (doc.blocks[0] as { children: Array<Record<string, unknown>> }).children.find(
            (c) => c.type === 'mention',
        );
        expect(mention).toMatchObject({ handle: 'alice.bsky.social', profileId: 'did:plc:xyz' });
    });
});
