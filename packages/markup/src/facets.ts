import { Source } from '@dimensiondev/enums';

import type { EntityFacets } from '#/detectEntities.js';

/**
 * A Bluesky AT Protocol richtext facet (`app.bsky.richtext.facet`). Byte offsets
 * are UTF-8, not UTF-16 string indices — {@link bskyFacetsToEntityFacets} handles
 * the conversion.
 */
export interface BskyRichTextFacet {
    index: { byteStart: number; byteEnd: number };
    features: BskyFacetFeature[];
}

export type BskyFacetFeature =
    | { $type: 'app.bsky.richtext.facet#mention'; did: string }
    | { $type: 'app.bsky.richtext.facet#link'; uri: string }
    | { $type: 'app.bsky.richtext.facet#tag'; tag: string }
    | { $type: string; [k: string]: unknown };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/**
 * Map Bluesky richtext facets + the post text to {@link EntityFacets} for
 * {@link detectEntities}. Mention facets carry only a DID, so the handle is read
 * back from the facet's byte span in the text. `#tag` facets are ignored (hashtags
 * are cheap to regex and rarely ambiguous).
 */
export function bskyFacetsToEntityFacets(facets: readonly BskyRichTextFacet[], text: string): EntityFacets {
    if (!facets.length) return {};
    const bytes = encoder.encode(text);
    const slice = (start: number, end: number) => decoder.decode(bytes.subarray(start, end));

    const mentions: EntityFacets['mentions'] = [];
    const links: EntityFacets['links'] = [];

    for (const facet of facets) {
        const raw = slice(facet.index.byteStart, facet.index.byteEnd);
        if (!raw) continue;

        for (const feature of facet.features) {
            if (feature.$type === 'app.bsky.richtext.facet#mention' && typeof feature.did === 'string') {
                mentions.push({ handle: raw.replace(/^@/, ''), profileId: feature.did, source: Source.Bsky });
            } else if (feature.$type === 'app.bsky.richtext.facet#link' && typeof feature.uri === 'string') {
                links.push({ raw, href: feature.uri });
            }
        }
    }

    const out: EntityFacets = {};
    if (mentions.length) out.mentions = mentions;
    if (links.length) out.links = links;
    return out;
}
