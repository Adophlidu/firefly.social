import type { SocialSource } from '@dimensiondev/enums';

/**
 * The single content token model. Every source string — a plaintext social post, a
 * GFM article body, a Snapshot proposal — is parsed into a `Document` of the same
 * shape, then rendered by one renderer. Parsers produce structure (blocks); a
 * shared entity pass fills in the entity inlines (`mention`, `cashtag`, …).
 *
 * Pure data — no React, no source-specific fields. Source lives only in the
 * entity payloads (`SocialSource`), never in the block structure.
 */

export interface Document {
    blocks: Block[];
}

// ── Blocks ──────────────────────────────────────────────────────────────────

export type Block =
    | ParagraphBlock
    | HeadingBlock
    | ListBlock
    | ListItemBlock
    | BlockquoteBlock
    | TableBlock
    | CodeBlock
    | ImageBlock
    | ThematicBreakBlock;

export type BlockType = Block['type'];

export interface ParagraphBlock {
    type: 'paragraph';
    children: Inline[];
}

export interface HeadingBlock {
    type: 'heading';
    level: 1 | 2 | 3 | 4 | 5 | 6;
    children: Inline[];
}

export interface ListBlock {
    type: 'list';
    ordered: boolean;
    /** First number of an ordered list (`null` = default 1 / unordered). */
    start: number | null;
    items: ListItemBlock[];
}

export interface ListItemBlock {
    type: 'listItem';
    children: Block[];
}

export interface BlockquoteBlock {
    type: 'blockquote';
    children: Block[];
}

export interface TableBlock {
    type: 'table';
    align: Array<'left' | 'right' | 'center' | null>;
    header: TableCell[];
    rows: TableCell[][];
}

export interface TableCell {
    children: Inline[];
}

export interface CodeBlock {
    type: 'code';
    lang: string | null;
    value: string;
}

/** A block-level (standalone) image. Inline images are `ImageInline`. */
export interface ImageBlock {
    type: 'image';
    src: string;
    alt: string | null;
    title: string | null;
}

export interface ThematicBreakBlock {
    type: 'thematicBreak';
}

// ── Inlines ─────────────────────────────────────────────────────────────────

export type Inline =
    | TextInline
    | EmphasisInline
    | StrongInline
    | StrikethroughInline
    | InlineCodeInline
    | BreakInline
    | LinkInline
    | ImageInline
    | EntityInline;

export type InlineType = Inline['type'];

export interface TextInline {
    type: 'text';
    value: string;
}

export interface EmphasisInline {
    type: 'emphasis';
    children: Inline[];
}

export interface StrongInline {
    type: 'strong';
    children: Inline[];
}

export interface StrikethroughInline {
    type: 'strikethrough';
    children: Inline[];
}

export interface InlineCodeInline {
    type: 'inlineCode';
    value: string;
}

export interface BreakInline {
    type: 'break';
}

/** An explicit markdown link — `[label](href)` or an autolink. */
export interface LinkInline {
    type: 'link';
    href: string;
    title: string | null;
    children: Inline[];
}

export interface ImageInline {
    type: 'image';
    src: string;
    alt: string | null;
    title: string | null;
}

// ── Entities (filled by the shared entity pass, never by a parser) ───────────

export type EntityInline =
    | MentionInline
    | CashtagInline
    | HashtagInline
    | UrlInline
    | AddressInline
    | TokenRefInline
    | ChannelInline
    | EmailInline;

export type EntityKind = EntityInline['type'];

/** `@handle`. `profileId` / `source` come from the source's structured data when available. */
export interface MentionInline {
    type: 'mention';
    handle: string;
    source: SocialSource | null;
    profileId: string | null;
    /** `true` when matched against a `facets` mention (the source API confirmed it), not the regex. */
    resolved: boolean;
    /** Verbatim matched text, so the renderer can show it unchanged. */
    raw: string;
}

/** `$SYMBOL` — a financial ticker. */
export interface CashtagInline {
    type: 'cashtag';
    symbol: string;
    raw: string;
}

export interface HashtagInline {
    type: 'hashtag';
    tag: string;
    source: SocialSource | null;
    raw: string;
}

/** A bare / autolinked URL (including `t.co` short links, resolved later by a service). */
export interface UrlInline {
    type: 'url';
    href: string;
    raw: string;
}

export interface AddressInline {
    type: 'address';
    chain: 'evm' | 'solana';
    value: string;
    raw: string;
}

/** A Twitter smart-tag token reference — `robinhood:0xabc…`, `solana:<base58>`, `near:native`. */
export interface TokenRefInline {
    type: 'tokenRef';
    /** Twitter chain/coin slug (`solana` | `ethereum` | `base` | `robinhood` | `near` | …). */
    chain: string;
    /** The contract address, or `native` for a chain's own coin. */
    value: string;
    raw: string;
}

/** A Farcaster/Lens channel reference — `/channel-name`. */
export interface ChannelInline {
    type: 'channel';
    id: string;
    source: SocialSource | null;
    raw: string;
}

export interface EmailInline {
    type: 'email';
    value: string;
    raw: string;
}

// ── Guards ──────────────────────────────────────────────────────────────────

const ENTITY_TYPES = new Set<InlineType>([
    'mention',
    'cashtag',
    'hashtag',
    'url',
    'address',
    'tokenRef',
    'channel',
    'email',
]);

export function isEntityInline(inline: Inline): inline is EntityInline {
    return ENTITY_TYPES.has(inline.type);
}

/** Inlines that carry `children` (a subtree the entity pass may recurse into). */
export function inlineChildren(inline: Inline): Inline[] | null {
    switch (inline.type) {
        case 'emphasis':
        case 'strong':
        case 'strikethrough':
        case 'link':
            return inline.children;
        default:
            return null;
    }
}
