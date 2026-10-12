import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { ALL_ENTITIES, DEFAULT_ENABLED, detectEntities } from '#/detectEntities.js';
import { parseMarkdown } from '#/parseMarkdown.js';
import { parsePlaintext } from '#/parsePlaintext.js';
import { type EntityInline, type Inline, isEntityInline } from '#/schema.js';
import { FARCASTER_KNOWN_MENTIONS, FARCASTER_POST, SNAPSHOT_BODY } from './fixtures.js';

const detect = (text: string, options: Parameters<typeof detectEntities>[1] = { enabled: ALL_ENTITIES }) =>
    entitiesOf(detectEntities(parsePlaintext(text), options));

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

describe('detectEntities — `enabled` scopes what gets detected (per-surface config)', () => {
    const text = 'gm @alice see $OP and #build at t.co/x9 or 0x1234567890abcdef1234567890abcdef12345678';

    it('DEFAULT_ENABLED skips cashtag and address (safe for long-form prose)', () => {
        expect(DEFAULT_ENABLED).not.toContain('cashtag');
        expect(DEFAULT_ENABLED).not.toContain('address');
        const kinds = detect(text, { source: Source.Farcaster, enabled: DEFAULT_ENABLED }).map((e) => e.type);
        expect(kinds).not.toContain('cashtag');
        expect(kinds).not.toContain('address');
        expect(kinds).toEqual(expect.arrayContaining(['mention', 'hashtag', 'url']));
    });

    it('ALL_ENTITIES adds cashtag + address', () => {
        const kinds = detect(text, { source: Source.Farcaster, enabled: ALL_ENTITIES }).map((e) => e.type);
        expect(kinds).toEqual(expect.arrayContaining(['cashtag', 'address']));
    });

    it('an explicit single-kind set detects only that kind', () => {
        const kinds = detect(text, { source: Source.Farcaster, enabled: ['url'] }).map((e) => e.type);
        expect(new Set(kinds)).toEqual(new Set(['url']));
    });

    it('an empty enabled set returns the document untouched', () => {
        const doc = parsePlaintext(text);
        expect(detectEntities(doc, { enabled: [] })).toBe(doc);
    });

    it('leaves entity-free text structurally identical', () => {
        const doc = parsePlaintext('just some plain words here');
        expect(detectEntities(doc, { enabled: ALL_ENTITIES })).toEqual(doc);
    });
});

describe('detectEntities — address / email / t.co', () => {
    it('detects a 40-hex EVM address, not a 39-hex string', () => {
        const [evm] = detect('send to 0x1234567890abcdef1234567890abcdef12345678 now');
        expect(evm).toMatchObject({ type: 'address', chain: 'evm' });
        expect(detect('short 0x1234567890abcdef1234567890abcdef1234567 x')).toHaveLength(0);
    });

    it('EVM wins the overlap against the Solana base58 pattern', () => {
        const ents = detect('0x1234567890abcdef1234567890abcdef12345678');
        expect(ents).toHaveLength(1);
        expect(ents[0]).toMatchObject({ type: 'address', chain: 'evm' });
    });

    it('detects a Solana-style base58 address only under ALL_ENTITIES', () => {
        const addr = '4Nd1mScGScSpUnPsQXu3o6i8U2FhXhVe6mYcP9xkA1bC';
        expect(detect(`pay ${addr} today`)[0]).toMatchObject({ type: 'address', chain: 'solana' });
        expect(detect(`pay ${addr} today`, { enabled: DEFAULT_ENABLED })).toHaveLength(0);
    });

    it('detects an email', () => {
        expect(detect('reach me at hello@example.com anytime')[0]).toMatchObject({
            type: 'email',
            value: 'hello@example.com',
        });
    });

    it('collapses a t.co link into a single url entity (no double match with URL_REGEX)', () => {
        const ents = detect('read t.co/abc123 later');
        expect(ents).toHaveLength(1);
        expect(ents[0]).toMatchObject({ type: 'url', raw: 't.co/abc123' });
    });
});

describe('detectEntities — mention resolution', () => {
    it('falls back to the regex when there is no known-mention list', () => {
        const [mention] = detect('hi @alice', { source: Source.Farcaster });
        expect(mention).toMatchObject({
            type: 'mention',
            handle: 'alice',
            profileId: null,
            source: Source.Farcaster,
            resolved: false,
        });
    });

    it('uses the source-specific mention pattern', () => {
        // Twitter: no dots, max 15 chars
        expect(detect('@abcdefghijklmnopqrstuvwxyz', { source: Source.Twitter })[0]).toMatchObject({
            handle: 'abcdefghijklmno',
        });
        expect(detect('@handle.eth', { source: Source.Twitter })[0]).toMatchObject({ handle: 'handle' });
        // default: keeps the dotted handle whole
        expect(detect('@handle.eth')[0]).toMatchObject({ handle: 'handle.eth' });
    });

    it('matches a known mention by its fullHandle', () => {
        const [mention] = detect('gm @lens/stani', {
            source: Source.Lens,
            knownMentions: [{ handle: 'stani', fullHandle: 'lens/stani', profileId: '5', source: Source.Lens }],
        });
        expect(mention).toMatchObject({ type: 'mention', handle: 'stani', profileId: '5', resolved: true });
    });

    it('marks a facets-matched mention resolved and a regex one unresolved', () => {
        const doc = detectEntities(parsePlaintext('@dwr.eth and @stranger'), {
            source: Source.Farcaster,
            facets: { mentions: [{ handle: 'dwr.eth', profileId: '3', source: Source.Farcaster }] },
        });
        const mentions = (doc.blocks[0] as { children: Inline[] }).children.filter((c) => c.type === 'mention');
        expect(mentions).toMatchObject([
            { handle: 'dwr.eth', resolved: true },
            { handle: 'stranger', resolved: false },
        ]);
    });

    it('keeps adjacent mentions separate with the whitespace between them', () => {
        const doc = detectEntities(parsePlaintext('@dwr.eth @v'), {
            source: Source.Farcaster,
            knownMentions: FARCASTER_KNOWN_MENTIONS,
            enabled: ALL_ENTITIES,
        });
        const kinds = (doc.blocks[0] as { children: Inline[] }).children.map((c) => c.type);
        expect(kinds).toEqual(['mention', 'text', 'mention']);
    });
});

describe('detectEntities — recursion into emphasis / strong', () => {
    it('detects an entity inside **strong**', () => {
        const doc = detectEntities(parseMarkdown('shoutout **@dwr.eth** today'), {
            source: Source.Farcaster,
            enabled: ALL_ENTITIES,
        });
        const para = doc.blocks[0] as { children: Inline[] };
        const strong = para.children.find((c) => c.type === 'strong') as { children: Inline[] };
        expect(strong.children[0]).toMatchObject({ type: 'mention', handle: 'dwr.eth' });
    });

    it('detects an entity inside *emphasis* but not inside `code`', () => {
        const emph = detectEntities(parseMarkdown('*$OP* to the moon'), { enabled: ALL_ENTITIES });
        expect(JSON.stringify(emph)).toContain('"cashtag"');

        const code = detectEntities(parseMarkdown('run `buy $OP`'), { enabled: ALL_ENTITIES });
        expect(JSON.stringify(code)).not.toContain('"cashtag"');
    });
});

describe('detectEntities — hashtag rules', () => {
    it('rejects an all-numeric hashtag, keeps an alphanumeric one', () => {
        expect(detect('gm #2024 season')).toHaveLength(0);
        expect(detect('gm #q4 season')[0]).toMatchObject({ type: 'hashtag', tag: 'q4' });
    });
});

describe('detectEntities — facets', () => {
    it('resolves a known link to its target href, keeping the raw text', () => {
        const [url] = detect('read t.co/x9 later', {
            enabled: ALL_ENTITIES,
            facets: { links: [{ raw: 't.co/x9', href: 'https://example.com/the-real-post' }] },
        });
        expect(url).toMatchObject({ type: 'url', raw: 't.co/x9', href: 'https://example.com/the-real-post' });
    });

    it('a known link wins the equal-span tie against the regex url detector', () => {
        const ents = detect('t.co/x9', {
            enabled: ALL_ENTITIES,
            facets: { links: [{ raw: 't.co/x9', href: 'https://real.example' }] },
        });
        expect(ents).toHaveLength(1);
        expect(ents[0]).toMatchObject({ href: 'https://real.example' });
    });

    it('mixes a known link with a regex-detected one elsewhere', () => {
        const ents = detect('see t.co/x9 and https://plain.example/p done', {
            enabled: ALL_ENTITIES,
            facets: { links: [{ raw: 't.co/x9', href: 'https://resolved.example' }] },
        });
        expect(ents.map((e) => (e as { href: string }).href)).toEqual([
            'https://resolved.example',
            'https://plain.example/p',
        ]);
    });

    it('ignores a known link whose raw text is not present', () => {
        expect(
            detect('nothing to see here', {
                enabled: ALL_ENTITIES,
                facets: { links: [{ raw: 't.co/x9', href: 'x' }] },
            }),
        ).toHaveLength(0);
    });

    it('facets.mentions behaves like knownMentions', () => {
        const viaFacets = detect('gm @dwr.eth', {
            source: Source.Farcaster,
            facets: { mentions: [{ handle: 'dwr.eth', profileId: '3', source: Source.Farcaster }] },
        });
        const viaShorthand = detect('gm @dwr.eth', {
            source: Source.Farcaster,
            knownMentions: [{ handle: 'dwr.eth', profileId: '3', source: Source.Farcaster }],
        });
        expect(viaFacets).toEqual(viaShorthand);
        expect(viaFacets[0]).toMatchObject({ type: 'mention', handle: 'dwr.eth', profileId: '3' });
    });

    it('facets.mentions takes precedence over the knownMentions shorthand', () => {
        const [mention] = detect('gm @a', {
            source: Source.Farcaster,
            facets: { mentions: [{ handle: 'a', profileId: 'from-facets' }] },
            knownMentions: [{ handle: 'a', profileId: 'from-shorthand' }],
        });
        expect(mention).toMatchObject({ profileId: 'from-facets' });
    });

    it('does not apply a known link when `url` detection is disabled', () => {
        expect(
            detect('read t.co/x9', { enabled: ['mention'], facets: { links: [{ raw: 't.co/x9', href: 'x' }] } }),
        ).toHaveLength(0);
    });
});

describe('detectEntities — mention boundary (CJK / punctuation before `@`)', () => {
    const mentions = (text: string, options: Parameters<typeof detectEntities>[1]) =>
        detect(text, { enabled: ALL_ENTITIES, ...options })
            .filter((e) => e.type === 'mention')
            .map((e) => (e as { raw: string }).raw);

    it('matches a mention right after CJK text or full-width punctuation', () => {
        expect(mentions('不是找@heyibinance 来帮你', { source: Source.Twitter })).toEqual(['@heyibinance']);
        expect(mentions('最重要的，@heyibinance 人生几何', { source: Source.Twitter })).toEqual(['@heyibinance']);
        expect(mentions('(@alice) and "@bob"', { source: Source.Twitter })).toEqual(['@alice', '@bob']);
    });

    it('matches a known mention after CJK text', () => {
        const ents = detect('不是找@heyibinance 来帮你', {
            source: Source.Twitter,
            knownMentions: [{ handle: 'heyibinance', profileId: '1', source: Source.Twitter }],
            enabled: ALL_ENTITIES,
        });
        expect(ents).toHaveLength(1);
        expect(ents[0]).toMatchObject({ type: 'mention', handle: 'heyibinance', resolved: true });
    });

    it('turns `你好@dwr.eth` into a mention, not an email', () => {
        expect(detect('你好@dwr.eth 和', { source: Source.Farcaster, enabled: ALL_ENTITIES })).toEqual([
            expect.objectContaining({ type: 'mention', raw: '@dwr.eth' }),
        ]);
    });

    it('still leaves emails, `a@b` and `/@x` URLs alone', () => {
        expect(detect('mail foo@bar.com now', { source: Source.Twitter, enabled: ALL_ENTITIES })).toEqual([
            expect.objectContaining({ type: 'email', raw: 'foo@bar.com' }),
        ]);
        expect(mentions('a@b c@d', { source: Source.Twitter })).toEqual([]);
        expect(
            detect('read https://medium.com/@alice/post-1 ok', { source: Source.Twitter, enabled: ALL_ENTITIES }),
        ).toEqual([expect.objectContaining({ type: 'url', raw: 'https://medium.com/@alice/post-1' })]);
        expect(mentions('node_modules/@types/react', { source: Source.Farcaster })).toEqual([]);
    });

    it('keeps the CJK boundary for cashtag, channel and hashtag', () => {
        expect(detect('中文/abc 中文#tag 中文$OP', { source: Source.Farcaster, enabled: ALL_ENTITIES })).toEqual([]);
    });

    it('prefers a known mention over a longer regex match', () => {
        expect(
            mentions('找@dwr来帮你', {
                source: Source.Farcaster,
                knownMentions: [{ handle: 'dwr', profileId: '3', source: Source.Farcaster }],
            }),
        ).toEqual(['@dwr']);
    });
});
