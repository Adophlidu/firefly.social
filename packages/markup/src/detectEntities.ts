import { type SocialSource, Source } from '@dimensiondev/enums';

import {
    CASHTAG_REGEX,
    CHANNEL_REGEX,
    EMAIL_REGEX,
    EVM_ADDRESS_REGEX,
    hashtagRegex,
    mentionRegex,
    SOLANA_ADDRESS_REGEX,
    TCO_URL_REGEX,
    TWITTER_TOKEN_REF_REGEX,
    URL_REGEX,
} from '#/regexps.js';
import {
    type Block,
    type Document,
    type EntityInline,
    type EntityKind,
    type Inline,
    inlineChildren,
    type TextInline,
} from '#/schema.js';

/** A mention the source's API already resolved — matched by handle, authoritative. */
export interface KnownMention {
    /** Bare handle, no leading `@` (e.g. `dwr.eth`). */
    handle: string;
    /** Fully-qualified handle if the source distinguishes it (e.g. `lens/stani`). */
    fullHandle?: string;
    source?: SocialSource;
    profileId?: string;
}

/** A link the source's API already resolved — e.g. a `t.co` short link and its target. */
export interface KnownLink {
    /** The literal text in the body. */
    raw: string;
    /** Where it actually points. */
    href: string;
}

/**
 * Structured data from a source's API, seeded before the regex pass so entity
 * identity comes from the platform rather than a guess. Per-source adapters
 * (Farcaster / Lens / Twitter in apps/web, Bluesky via {@link bskyFacetsToEntityFacets})
 * produce this shape. Extensible — more entity kinds can be added over time.
 */
export interface EntityFacets {
    /** Resolved mentions — matched by handle before the mention regex. */
    mentions?: KnownMention[];
    /** Resolved links — the raw text becomes a `url` entity carrying the real href. */
    links?: KnownLink[];
}

export interface DetectEntitiesOptions {
    source?: SocialSource | null;
    /** Structured data from the source API, applied before the regex detectors. */
    facets?: EntityFacets;
    /** Shorthand for `facets: { mentions }`; ignored when `facets.mentions` is set. */
    knownMentions?: KnownMention[];
    /** Entity kinds to attempt. Omit for {@link DEFAULT_ENABLED}. */
    enabled?: Iterable<EntityKind>;
}

/** The conservative default — safe for long-form prose (no address/cashtag guessing). */
export const DEFAULT_ENABLED: readonly EntityKind[] = ['mention', 'url', 'hashtag', 'channel', 'email'];

/** The full set — timeline posts opt into address + cashtag + Twitter smart-tag detection. */
export const ALL_ENTITIES: readonly EntityKind[] = [
    'mention',
    'cashtag',
    'hashtag',
    'url',
    'address',
    'tokenRef',
    'channel',
    'email',
];

/**
 * Fixed match priority. Replaces the "plugin order is load-bearing" comments in
 * apps/web's Markup.tsx — when two patterns match overlapping spans, the earlier
 * kind in this list wins.
 */
const PRIORITY: EntityKind[] = ['mention', 'email', 'url', 'cashtag', 'channel', 'hashtag', 'tokenRef', 'address'];

interface DetectContext {
    source: SocialSource | null;
    enabled: Set<EntityKind>;
    mentions: KnownMention[];
    links: KnownLink[];
}

interface RawMatch {
    start: number;
    end: number;
    kind: EntityKind;
    make: (raw: string) => EntityInline;
    /** Came from source API facets rather than a regex guess. */
    known?: boolean;
}

/** True when `text[index]` starts at string-start or right after whitespace. */
function atBoundary(text: string, index: number): boolean {
    return index === 0 || /\s/.test(text[index - 1]!);
}

/**
 * True when an `@` at `text[index]` may start a mention. Follows twitter-text: anything
 * but a word char or `!#$%&*@＠` may precede it, so `找@a` and `，@a` match while
 * `foo@bar.com` stays an email. `/` is excluded too, so `medium.com/@a` stays one URL.
 */
function atMentionBoundary(text: string, index: number): boolean {
    return index === 0 || !/[A-Za-z0-9_!#$%&*@＠/]/.test(text[index - 1]!);
}

/** Every non-overlapping occurrence of `needle` in `text`. */
function* indicesOf(text: string, needle: string): Generator<number> {
    if (!needle) return;
    let from = 0;
    for (;;) {
        const at = text.indexOf(needle, from);
        if (at < 0) return;
        yield at;
        from = at + needle.length;
    }
}

function collectMatches(text: string, ctx: DetectContext): RawMatch[] {
    const matches: RawMatch[] = [];

    // 1. Known links (authoritative) — the raw text keeps showing, the href is the resolved target.
    if (ctx.enabled.has('url')) {
        for (const link of ctx.links) {
            for (const at of indicesOf(text, link.raw)) {
                matches.push({
                    start: at,
                    end: at + link.raw.length,
                    kind: 'url',
                    make: (raw) => ({ type: 'url', href: link.href, raw }),
                    known: true,
                });
            }
        }
    }

    // 2. Known mentions (authoritative) — longest handle first so `@a.lens` wins over `@a`.
    if (ctx.enabled.has('mention') && ctx.mentions.length) {
        const byLength = [...ctx.mentions].sort(
            (a, b) => (b.fullHandle ?? b.handle).length - (a.fullHandle ?? a.handle).length,
        );
        for (const mention of byLength) {
            for (const handle of new Set([mention.handle, mention.fullHandle].filter(Boolean) as string[])) {
                for (const at of indicesOf(text, `@${handle}`)) {
                    const end = at + handle.length + 1;
                    if (atMentionBoundary(text, at) && !/[\w.-]/.test(text[end] ?? '')) {
                        matches.push({
                            start: at,
                            end,
                            kind: 'mention',
                            known: true,
                            make: (raw) => ({
                                type: 'mention',
                                handle: mention.handle,
                                source: mention.source ?? ctx.source,
                                profileId: mention.profileId ?? null,
                                resolved: true,
                                raw,
                            }),
                        });
                    }
                }
            }
        }
    }

    // 3. Regex detectors.
    const run = (
        regex: RegExp,
        kind: EntityKind,
        make: RawMatch['make'],
        opts: { boundary?: (text: string, index: number) => boolean } = {},
    ) => {
        if (!ctx.enabled.has(kind)) return;
        regex.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = regex.exec(text))) {
            if (m[0] === '') {
                regex.lastIndex += 1;
                continue;
            }
            if (opts.boundary && !opts.boundary(text, m.index)) continue;
            matches.push({ start: m.index, end: m.index + m[0].length, kind, make });
        }
    };

    if (ctx.enabled.has('mention')) {
        // A bare `@x` may follow CJK text or punctuation (`找@x`, `，@x`), but not a word
        // char: `foo@bar.com` is an email, never a mention.
        run(
            mentionRegex(ctx.source),
            'mention',
            (raw) => ({
                type: 'mention',
                handle: raw.replace(/^@/, ''),
                source: ctx.source,
                profileId: null,
                resolved: false,
                raw,
            }),
            { boundary: atMentionBoundary },
        );
    }
    run(TCO_URL_REGEX, 'url', (raw) => ({ type: 'url', href: raw, raw }));
    run(URL_REGEX, 'url', (raw) => ({ type: 'url', href: raw, raw }));
    run(EMAIL_REGEX, 'email', (raw) => ({ type: 'email', value: raw, raw }));
    run(CASHTAG_REGEX, 'cashtag', (raw) => ({ type: 'cashtag', symbol: raw.replace(/^\$/, ''), raw }), {
        boundary: atBoundary,
    });
    run(CHANNEL_REGEX, 'channel', (raw) => ({ type: 'channel', id: raw.replace(/^\//, ''), source: ctx.source, raw }), {
        boundary: atBoundary,
    });
    run(
        hashtagRegex(ctx.source),
        'hashtag',
        (raw) => ({ type: 'hashtag', tag: raw.replace(/^#/, ''), source: ctx.source, raw }),
        { boundary: atBoundary },
    );
    run(EVM_ADDRESS_REGEX, 'address', (raw) => ({ type: 'address', chain: 'evm', value: raw, raw }));
    run(SOLANA_ADDRESS_REGEX, 'address', (raw) => ({ type: 'address', chain: 'solana', value: raw, raw }));
    // A Twitter `chain:address` smart tag spans the same text as the bare address match
    // above; PRIORITY keeps the tokenRef. Twitter-only — other sources never emit it.
    if (ctx.source === Source.Twitter) {
        run(
            TWITTER_TOKEN_REF_REGEX,
            'tokenRef',
            (raw) => {
                const at = raw.indexOf(':');
                return { type: 'tokenRef', chain: raw.slice(0, at), value: raw.slice(at + 1), raw };
            },
            { boundary: atBoundary },
        );
    }

    return matches;
}

/**
 * Drop matches that overlap a kept one; higher {@link PRIORITY}, then known (from
 * facets) over regex, then earlier start, then longer, wins. Known beats a longer regex
 * match so Farcaster's permissive pattern can't swallow `@dwr来帮你` past a resolved `@dwr`.
 */
function resolveOverlaps(matches: RawMatch[]): RawMatch[] {
    const ranked = matches
        .map((match, order) => ({ match, order }))
        .sort((a, b) => {
            const pa = PRIORITY.indexOf(a.match.kind);
            const pb = PRIORITY.indexOf(b.match.kind);
            if (pa !== pb) return pa - pb;
            if (!!a.match.known !== !!b.match.known) return a.match.known ? -1 : 1;
            if (a.match.start !== b.match.start) return a.match.start - b.match.start;
            const lenDiff = b.match.end - b.match.start - (a.match.end - a.match.start);
            return lenDiff !== 0 ? lenDiff : a.order - b.order;
        })
        .map(({ match }) => match);

    const kept: RawMatch[] = [];
    for (const match of ranked) {
        if (kept.some((k) => match.start < k.end && k.start < match.end)) continue;
        kept.push(match);
    }

    return kept.sort((a, b) => a.start - b.start);
}

function splitText(node: TextInline, ctx: DetectContext): Inline[] {
    const { value } = node;
    const matches = resolveOverlaps(collectMatches(value, ctx));
    if (!matches.length) return [node];

    const out: Inline[] = [];
    let cursor = 0;
    for (const match of matches) {
        if (match.start > cursor) out.push({ type: 'text', value: value.slice(cursor, match.start) });
        out.push(match.make(value.slice(match.start, match.end)));
        cursor = match.end;
    }

    if (cursor < value.length) out.push({ type: 'text', value: value.slice(cursor) });
    return out;
}

function walkInlines(inlines: Inline[], ctx: DetectContext): Inline[] {
    const out: Inline[] = [];
    for (const inline of inlines) {
        if (inline.type === 'text') {
            out.push(...splitText(inline, ctx));
            continue;
        }
        // Never descend into an explicit link (already a link) or inline code.
        if (inline.type === 'link' || inline.type === 'inlineCode') {
            out.push(inline);
            continue;
        }
        const children = inlineChildren(inline);
        if (children) {
            out.push({ ...inline, children: walkInlines(children, ctx) } as Inline);
        } else {
            out.push(inline);
        }
    }

    return out;
}

function walkBlocks(blocks: Block[], ctx: DetectContext): Block[] {
    return blocks.map((block): Block => {
        switch (block.type) {
            case 'paragraph':
            case 'heading':
                return { ...block, children: walkInlines(block.children, ctx) };
            case 'blockquote':
            case 'listItem':
                return { ...block, children: walkBlocks(block.children, ctx) };
            case 'list':
                return {
                    ...block,
                    items: block.items.map(
                        (item) => ({ ...item, children: walkBlocks(item.children, ctx) }) as typeof item,
                    ),
                };
            case 'table':
                return {
                    ...block,
                    header: block.header.map((cell) => ({ children: walkInlines(cell.children, ctx) })),
                    rows: block.rows.map((row) => row.map((cell) => ({ children: walkInlines(cell.children, ctx) }))),
                };
            default:
                return block;
        }
    });
}

/**
 * One inline pass over a parsed {@link Document}: turns raw `@handle` / `$SYM` /
 * URL / … text into typed entity inlines. Runs the same everywhere — article,
 * snapshot, post — differing only by `source`, `enabled`, and `facets`.
 * Idempotent; safe to call once after any parser.
 */
export function detectEntities(doc: Document, options: DetectEntitiesOptions = {}): Document {
    const enabled = new Set<EntityKind>(options.enabled ?? DEFAULT_ENABLED);
    if (!enabled.size) return doc;
    const ctx: DetectContext = {
        source: options.source ?? null,
        enabled,
        mentions: options.facets?.mentions ?? options.knownMentions ?? [],
        links: options.facets?.links ?? [],
    };
    return { blocks: walkBlocks(doc.blocks, ctx) };
}
