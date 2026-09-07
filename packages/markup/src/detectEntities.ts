import type { SocialSource } from '@dimensiondev/enums';

import {
    CASHTAG_REGEX,
    CHANNEL_REGEX,
    EMAIL_REGEX,
    EVM_ADDRESS_REGEX,
    hashtagRegex,
    mentionRegex,
    SOLANA_ADDRESS_REGEX,
    TCO_URL_REGEX,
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

export interface DetectEntitiesOptions {
    source?: SocialSource | null;
    /** Resolved mentions from the source API — tried before the mention regex. */
    knownMentions?: KnownMention[];
    /** Entity kinds to attempt. Omit for {@link DEFAULT_ENABLED}. */
    enabled?: Iterable<EntityKind>;
}

/** The conservative default — safe for long-form prose (no address/cashtag guessing). */
export const DEFAULT_ENABLED: readonly EntityKind[] = ['mention', 'url', 'hashtag', 'channel', 'email'];

/** The full set — timeline posts opt into address + cashtag detection. */
export const ALL_ENTITIES: readonly EntityKind[] = [
    'mention',
    'cashtag',
    'hashtag',
    'url',
    'address',
    'channel',
    'email',
];

/**
 * Fixed match priority. Replaces the "plugin order is load-bearing" comments in
 * apps/web's Markup.tsx — when two patterns match overlapping spans, the earlier
 * kind in this list wins.
 */
const PRIORITY: EntityKind[] = ['mention', 'email', 'url', 'cashtag', 'channel', 'hashtag', 'address'];

interface RawMatch {
    start: number;
    end: number;
    kind: EntityKind;
    make: (raw: string) => EntityInline;
}

/** True when `text[index]` starts at string-start or right after whitespace. */
function atBoundary(text: string, index: number): boolean {
    return index === 0 || /\s/.test(text[index - 1]!);
}

function collectMatches(
    text: string,
    source: SocialSource | null,
    enabled: Set<EntityKind>,
    known: KnownMention[],
): RawMatch[] {
    const matches: RawMatch[] = [];

    // 1. Known mentions (authoritative) — longest handle first so `@a.lens` wins over `@a`.
    if (enabled.has('mention') && known.length) {
        const byLength = [...known].sort(
            (a, b) => (b.fullHandle ?? b.handle).length - (a.fullHandle ?? a.handle).length,
        );
        for (const mention of byLength) {
            for (const handle of new Set([mention.handle, mention.fullHandle].filter(Boolean) as string[])) {
                let from = 0;
                for (;;) {
                    const at = text.indexOf(`@${handle}`, from);
                    if (at < 0) break;
                    const end = at + handle.length + 1;
                    if (atBoundary(text, at) && !/[\w.-]/.test(text[end] ?? '')) {
                        matches.push({
                            start: at,
                            end,
                            kind: 'mention',
                            make: (raw) => ({
                                type: 'mention',
                                handle: mention.handle,
                                source: mention.source ?? source,
                                profileId: mention.profileId ?? null,
                                raw,
                            }),
                        });
                    }
                    from = end;
                }
            }
        }
    }

    // 2. Regex detectors.
    const run = (regex: RegExp, kind: EntityKind, make: RawMatch['make'], opts: { boundary?: boolean } = {}) => {
        if (!enabled.has(kind)) return;
        regex.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = regex.exec(text))) {
            if (m[0] === '') {
                regex.lastIndex += 1;
                continue;
            }
            if (opts.boundary && !atBoundary(text, m.index)) continue;
            matches.push({ start: m.index, end: m.index + m[0].length, kind, make });
        }
    };

    if (enabled.has('mention')) {
        // `boundary: true` — a bare `@x` is only a mention at string-start or after
        // whitespace; `foo@bar.com` is an email, never a mention.
        run(
            mentionRegex(source),
            'mention',
            (raw) => ({
                type: 'mention',
                handle: raw.replace(/^@/, ''),
                source,
                profileId: null,
                raw,
            }),
            { boundary: true },
        );
    }
    run(TCO_URL_REGEX, 'url', (raw) => ({ type: 'url', href: raw, raw }));
    run(URL_REGEX, 'url', (raw) => ({ type: 'url', href: raw, raw }));
    run(EMAIL_REGEX, 'email', (raw) => ({ type: 'email', value: raw, raw }));
    run(CASHTAG_REGEX, 'cashtag', (raw) => ({ type: 'cashtag', symbol: raw.replace(/^\$/, ''), raw }), {
        boundary: true,
    });
    run(CHANNEL_REGEX, 'channel', (raw) => ({ type: 'channel', id: raw.replace(/^\//, ''), source, raw }), {
        boundary: true,
    });
    run(hashtagRegex(source), 'hashtag', (raw) => ({ type: 'hashtag', tag: raw.replace(/^#/, ''), source, raw }), {
        boundary: true,
    });
    run(EVM_ADDRESS_REGEX, 'address', (raw) => ({ type: 'address', chain: 'evm', value: raw, raw }));
    run(SOLANA_ADDRESS_REGEX, 'address', (raw) => ({ type: 'address', chain: 'solana', value: raw, raw }));

    return matches;
}

/** Drop matches that overlap a kept one; higher {@link PRIORITY}, then earlier start, then longer, wins. */
function resolveOverlaps(matches: RawMatch[]): RawMatch[] {
    const ranked = [...matches].sort((a, b) => {
        const pa = PRIORITY.indexOf(a.kind);
        const pb = PRIORITY.indexOf(b.kind);
        if (pa !== pb) return pa - pb;
        if (a.start !== b.start) return a.start - b.start;
        return b.end - b.start - (a.end - a.start);
    });
    const kept: RawMatch[] = [];
    for (const match of ranked) {
        if (kept.some((k) => match.start < k.end && k.start < match.end)) continue;
        kept.push(match);
    }

    return kept.sort((a, b) => a.start - b.start);
}

function splitText(
    node: TextInline,
    source: SocialSource | null,
    enabled: Set<EntityKind>,
    known: KnownMention[],
): Inline[] {
    const { value } = node;
    const matches = resolveOverlaps(collectMatches(value, source, enabled, known));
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

function walkInlines(
    inlines: Inline[],
    source: SocialSource | null,
    enabled: Set<EntityKind>,
    known: KnownMention[],
): Inline[] {
    const out: Inline[] = [];
    for (const inline of inlines) {
        if (inline.type === 'text') {
            out.push(...splitText(inline, source, enabled, known));
            continue;
        }
        // Never descend into an explicit link (already a link) or inline code.
        if (inline.type === 'link' || inline.type === 'inlineCode') {
            out.push(inline);
            continue;
        }
        const children = inlineChildren(inline);
        if (children) {
            out.push({ ...inline, children: walkInlines(children, source, enabled, known) } as Inline);
        } else {
            out.push(inline);
        }
    }

    return out;
}

function walkBlocks(
    blocks: Block[],
    source: SocialSource | null,
    enabled: Set<EntityKind>,
    known: KnownMention[],
): Block[] {
    return blocks.map((block): Block => {
        switch (block.type) {
            case 'paragraph':
            case 'heading':
                return { ...block, children: walkInlines(block.children, source, enabled, known) };
            case 'blockquote':
            case 'listItem':
                return { ...block, children: walkBlocks(block.children, source, enabled, known) };
            case 'list':
                return {
                    ...block,
                    items: block.items.map(
                        (item) =>
                            ({ ...item, children: walkBlocks(item.children, source, enabled, known) }) as typeof item,
                    ),
                };
            case 'table':
                return {
                    ...block,
                    header: block.header.map((cell) => ({
                        children: walkInlines(cell.children, source, enabled, known),
                    })),
                    rows: block.rows.map((row) =>
                        row.map((cell) => ({ children: walkInlines(cell.children, source, enabled, known) })),
                    ),
                };
            default:
                return block;
        }
    });
}

/**
 * One inline pass over a parsed {@link Document}: turns raw `@handle` / `$SYM` /
 * URL / … text into typed entity inlines. Runs the same everywhere — article,
 * snapshot, post — differing only by `source`, `enabled`, and `knownMentions`.
 * Idempotent; safe to call once after any parser.
 */
export function detectEntities(doc: Document, options: DetectEntitiesOptions = {}): Document {
    const source = options.source ?? null;
    const enabled = new Set<EntityKind>(options.enabled ?? DEFAULT_ENABLED);
    const known = options.knownMentions ?? [];
    if (!enabled.size) return doc;
    return { blocks: walkBlocks(doc.blocks, source, enabled, known) };
}
