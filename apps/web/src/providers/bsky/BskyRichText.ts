import type { AppBskyRichtextFacet } from '@atproto/api';
import tlds from 'tlds';

import type { BskyClient } from '#/providers/bsky/BskyClient.js';
import { BskyType } from '#/providers/bsky/bskyEnums.js';
import { isBsky } from '#/providers/bsky/bskyTypes.js';

type Facet = AppBskyRichtextFacet.Main;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const suffixes = new Set(tlds);
const validDomain = (domain: string) => suffixes.has(domain.slice(domain.lastIndexOf('.') + 1));

class Segment {
    constructor(
        public text: string,
        public facet?: Facet,
    ) {}
    get link() {
        return this.facet?.features.find(isBsky.richtextFacetLink);
    }
    get mention() {
        return this.facet?.features.find(isBsky.richtextFacetMention);
    }
    isLink() {
        return !!this.link;
    }
    isMention() {
        return !!this.mention;
    }
}

/** Facet offsets are UTF-8 bytes, not JavaScript UTF-16 indices. */
export class BskyRichText {
    text: string;
    facets?: Facet[];
    constructor({ text, facets }: { text: string; facets?: Facet[] }) {
        this.text = text;
        this.facets = facets
            ?.filter((f) => f.index.byteStart <= f.index.byteEnd)
            .sort((a, b) => a.index.byteStart - b.index.byteStart);
    }
    *segments() {
        const bytes = encoder.encode(this.text);
        let cursor = 0;
        if (!this.facets?.length) {
            yield new Segment(this.text);
            return;
        }

        for (const facet of this.facets) {
            const { byteStart, byteEnd } = facet.index;
            if (byteStart < cursor) continue;
            if (byteStart > cursor) yield new Segment(decoder.decode(bytes.slice(cursor, byteStart)));
            if (byteStart < byteEnd) {
                const text = decoder.decode(bytes.slice(byteStart, byteEnd));
                yield new Segment(text, text.trim() ? facet : undefined);
            }
            cursor = byteEnd;
        }

        if (cursor < bytes.length) yield new Segment(decoder.decode(bytes.slice(cursor)));
    }
    // Detection patterns and punctuation rules are adapted from @atproto/api:
    // https://github.com/bluesky-social/atproto/blob/main/packages/api/src/rich-text/util.ts
    // https://github.com/bluesky-social/atproto/blob/main/packages/api/src/rich-text/detection.ts
    async detectFacets(client: BskyClient, signal?: AbortSignal) {
        signal?.throwIfAborted();
        const facets: Facet[] = [];
        const append = (start: number, length: number, feature: Facet['features'][number]) => {
            facets.push({
                index: {
                    byteStart: encoder.encode(this.text.slice(0, start)).length,
                    byteEnd: encoder.encode(this.text.slice(0, start + length)).length,
                },
                features: [feature],
            });
        };
        const mentions: Array<Promise<void>> = [];
        // SDK MENTION_REGEX: match @handle after the start, whitespace, or "(";
        // the handle contains ASCII letters, digits, dots, and hyphens, ending at a word boundary.
        // https://github.com/bluesky-social/atproto/blob/main/packages/api/src/rich-text/util.ts
        for (const match of this.text.matchAll(/(^|\s|\()(@)([a-zA-Z0-9.-]+)(\b)/g)) {
            const handle = match[3];
            if (!validDomain(handle) && !handle.endsWith('.test')) continue;
            const start = match.index + match[1].length;
            mentions.push(
                client.com.atproto.identity
                    .resolveHandle({ handle }, { signal })
                    .then(({ data }) => {
                        append(start, handle.length + 1, { $type: BskyType.RichtextFacetMention, did: data.did });
                    })
                    .catch((error: unknown) => {
                        if (signal?.aborted) throw error;
                    }),
            );
        }

        // SDK URL_REGEX: match an HTTP(S) URL or a bare domain after the start, whitespace, or "(".
        // Consume non-whitespace characters; bare domains are checked against the TLD list below.
        // https://github.com/bluesky-social/atproto/blob/main/packages/api/src/rich-text/util.ts
        for (const match of this.text.matchAll(
            /(^|\s|\()((https?:\/\/[^\s]+)|((?<domain>[a-z][a-z0-9]*(\.[a-z0-9]+)+)[^\s]*))/gim,
        )) {
            let uri = match[2];
            if (!uri.startsWith('http')) {
                if (!match.groups?.domain || !validDomain(match.groups.domain)) continue;
                uri = `https://${uri}`;
            }
            let length = match[2].length;
            // Strip one trailing sentence punctuation character from the URL, as the SDK does.
            // https://github.com/bluesky-social/atproto/blob/main/packages/api/src/rich-text/detection.ts
            if (/[.,;:!?]$/.test(uri)) {
                uri = uri.slice(0, -1);
                length -= 1;
            }
            if (uri.endsWith(')') && !uri.includes('(')) {
                uri = uri.slice(0, -1);
                length -= 1;
            }
            append(match.index + match[1].length, length, { $type: BskyType.RichtextFacetLink, uri });
        }

        // Match ASCII/full-width # after the start or whitespace, then collect non-whitespace text.
        // This splits the SDK TAG_REGEX into candidate matching and explicit validation below.
        // https://github.com/bluesky-social/atproto/blob/main/packages/api/src/rich-text/util.ts
        for (const match of this.text.matchAll(/(^|\s)[#＃](\S*)/gu)) {
            // Stop at the same invisible characters excluded by the SDK TAG_REGEX.
            const boundary = ['\u00ad', '\u2060', '\u200a', '\u200b', '\u200c', '\u200d', '\u20e2'].reduce(
                (end, character) => {
                    const index = match[2].indexOf(character);
                    return index < 0 ? end : Math.min(end, index);
                },
                match[2].length,
            );
            // SDK TRAILING_PUNCTUATION_REGEX removes one or more Unicode punctuation characters at the end.
            const tag = match[2]
                .slice(0, boundary)
                .trim()
                .replace(/\p{P}+$/gu, '');
            // Require at least one character other than an ASCII digit, whitespace, or Unicode punctuation.
            // Together with the emoji-modifier and length checks, this rejects empty/numeric-only tags.
            if (!tag || tag.startsWith('\ufe0f') || tag.length > 64 || !/[^\d\s\p{P}]/u.test(tag)) continue;
            append(match.index + match[1].length, tag.length + 1, { $type: BskyType.RichtextFacetTag, tag });
        }

        // SDK CASHTAG_REGEX: $ plus 1–5 ASCII letters/digits, starting with a letter.
        // Require the start, whitespace, or "(" before it and whitespace, end, or listed punctuation after it.
        // https://github.com/bluesky-social/atproto/blob/main/packages/api/src/rich-text/util.ts
        for (const match of this.text.matchAll(/(^|\s|\()\$([A-Za-z][A-Za-z0-9]{0,4})(?=\s|$|[.,;:!?)"'\u2019])/gu)) {
            append(match.index + match[1].length, match[2].length + 1, {
                $type: BskyType.RichtextFacetTag,
                tag: '$' + match[2].toUpperCase(),
            });
        }

        await Promise.all(mentions);
        signal?.throwIfAborted();
        this.facets = facets.length ? facets.sort((a, b) => a.index.byteStart - b.index.byteStart) : undefined;
    }
}
