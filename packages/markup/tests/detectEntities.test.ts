import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { ALL_ENTITIES, detectEntities } from '#/detectEntities.js';
import { parseMarkdown } from '#/parseMarkdown.js';
import { parsePlaintext } from '#/parsePlaintext.js';
import { type EntityInline, type Inline, isEntityInline } from '#/schema.js';
import { FARCASTER_KNOWN_MENTIONS, FARCASTER_POST, SNAPSHOT_BODY } from './fixtures.js';

function entitiesOf(doc: { blocks: unknown[] }): EntityInline[] {
    const out: EntityInline[] = [];
    const walkInline = (inlines: Inline[]) => {
        for (const inline of inlines) {
            if (isEntityInline(inline)) out.push(inline);
            else if ('children' in inline && Array.isArray(inline.children)) walkInline(inline.children as Inline[]);
        }
    };
    const walkBlock = (blocks: unknown[]) => {
        for (const block of blocks as Array<Record<string, unknown>>) {
            switch (block.type) {
                case 'paragraph':
                case 'heading':
                    walkInline(block.children as Inline[]);
                    break;
                case 'blockquote':
                case 'listItem':
                    walkBlock(block.children as unknown[]);
                    break;
                case 'list':
                    for (const item of block.items as Array<{ children: unknown[] }>) walkBlock(item.children);
                    break;
                case 'table':
                    for (const cell of block.header as Array<{ children: Inline[] }>) walkInline(cell.children);
                    for (const row of block.rows as Array<Array<{ children: Inline[] }>>)
                        for (const cell of row) walkInline(cell.children);
                    break;
                default:
                    break;
            }
        }
    };
    walkBlock(doc.blocks);
    return out;
}

describe('detectEntities — Farcaster post (plaintext, ALL entities)', () => {
    const doc = detectEntities(parsePlaintext(FARCASTER_POST), {
        source: Source.Farcaster,
        knownMentions: FARCASTER_KNOWN_MENTIONS,
        enabled: ALL_ENTITIES,
    });
    const ents = entitiesOf(doc);
    const byKind = (k: string) => ents.filter((e) => e.type === k);

    it('resolves known mentions with profileId, not the regex fallback', () => {
        const mentions = byKind('mention');
        expect(mentions.map((m) => (m as { handle: string }).handle).sort()).toEqual(['dwr.eth', 'v']);
        expect(mentions.every((m) => (m as { profileId: string | null }).profileId !== null)).toBe(true);
    });

    it('detects $cashtag, #hashtag, /channel and the URL', () => {
        expect(byKind('cashtag').map((e) => (e as { symbol: string }).symbol)).toEqual(['OP']);
        expect(byKind('hashtag').map((e) => (e as { tag: string }).tag)).toEqual(['onchain']);
        expect(byKind('channel').map((e) => (e as { id: string }).id)).toEqual(['founders']);
        expect(byKind('url')).toHaveLength(1);
    });

    it('does not match $ / # / / inside a word (boundary required)', () => {
        const d = detectEntities(parsePlaintext('a$b c#d e/f'), { enabled: ALL_ENTITIES });
        expect(entitiesOf(d)).toHaveLength(0);
    });
});

describe('detectEntities — runs the same on parsed markdown', () => {
    const doc = detectEntities(parseMarkdown(SNAPSHOT_BODY), {
        enabled: ALL_ENTITIES,
    });
    const ents = entitiesOf(doc);

    it('linkifies the autolinked URL and the #grants hashtag in the summary', () => {
        expect(ents.some((e) => e.type === 'url')).toBe(true);
        expect(ents.some((e) => e.type === 'hashtag' && (e as { tag: string }).tag === 'grants')).toBe(true);
    });

    it('picks up vitalik.twitter as a URL entity', () => {
        expect(ents.some((e) => e.type === 'url' && (e as { raw: string }).raw.includes('vitalik.twitter'))).toBe(true);
    });
});

describe('detectEntities — never descends into links or inline code', () => {
    it('leaves an existing markdown link untouched', () => {
        const doc = detectEntities(parseMarkdown('see [our $OP guide](https://x.com) now'), { enabled: ALL_ENTITIES });
        const ents = entitiesOf(doc);
        // the bare "now" has nothing; the link text "$OP" must NOT become a cashtag
        expect(ents.filter((e) => e.type === 'cashtag')).toHaveLength(0);
    });

    it('leaves inline code untouched', () => {
        const doc = detectEntities(parseMarkdown('run `deploy @prod` first'), { enabled: ALL_ENTITIES });
        expect(entitiesOf(doc).filter((e) => e.type === 'mention')).toHaveLength(0);
    });
});

describe('detectEntities — priority + overlap', () => {
    it('prefers a known mention over an overlapping URL-ish match', () => {
        const doc = detectEntities(parsePlaintext('ping @alice.eth today'), {
            source: Source.Farcaster,
            knownMentions: [{ handle: 'alice.eth', profileId: '9', source: Source.Farcaster }],
            enabled: ALL_ENTITIES,
        });
        const ents = entitiesOf(doc);
        expect(ents).toHaveLength(1);
        expect(ents[0]!.type).toBe('mention');
    });

    it('is idempotent', () => {
        const once = detectEntities(parsePlaintext(FARCASTER_POST), {
            source: Source.Farcaster,
            enabled: ALL_ENTITIES,
        });
        const twice = detectEntities(once, { source: Source.Farcaster, enabled: ALL_ENTITIES });
        expect(twice).toEqual(once);
    });
});
