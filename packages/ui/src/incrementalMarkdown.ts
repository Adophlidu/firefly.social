import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

import { remarkCjkFriendlyStrong } from '#/cjkFriendlyStrong.js';

/**
 * Trailing blocks kept unstable. Appended text reshapes at most the last
 * block; the second-to-last is a safety margin so a freeze never has to
 * reason about the parse frontier (a paragraph becoming an underline heading,
 * a list continuing after a blank line, an unclosed fence swallowing lines).
 */
const UNSTABLE_TAIL_BLOCKS = 2;

interface ParsePosition {
    readonly offset?: number;
}

interface ParseNode {
    readonly position?: {
        readonly start: ParsePosition;
        readonly end: ParsePosition;
    };
}

interface MarkdownRoot {
    readonly children: readonly ParseNode[];
}

export type MarkdownParse = (text: string) => MarkdownRoot;

/**
 * `~` is how a reply writes "about" (`~$278k … ~$92k`); with remark-gfm's default a pair of
 * them strikes through everything in between. Strikethrough takes `~~`, as on GitHub.
 */
export const REMARK_GFM_OPTIONS = { singleTilde: false } as const;

const processor = unified().use(remarkParse).use(remarkGfm, REMARK_GFM_OPTIONS).use(remarkCjkFriendlyStrong);

export const parseGfm: MarkdownParse = (text) => processor.parse(text);

/** A top-level source region with a render key stable across streaming chunks. */
export interface MarkdownSlice {
    /** Absolute start offset in the full source — reused as the React key. */
    readonly key: number;
    readonly start: number;
    readonly end: number;
}

export interface IncrementalMarkdownBlocks {
    readonly frozen: readonly MarkdownSlice[];
    readonly tail: readonly MarkdownSlice[];
    readonly generation: number;
}

function sliceOf(node: ParseNode, base: number, index: number, textLength: number, isLast: boolean): MarkdownSlice {
    const startOffset = node.position?.start.offset;
    const endOffset = node.position?.end.offset;
    const start = startOffset === undefined ? base : base + startOffset;
    let end = endOffset === undefined ? textLength : base + endOffset;
    if (isLast && end < textLength) end = textLength;
    return {
        key: startOffset === undefined ? -(index + 1) : base + startOffset,
        start,
        end,
    };
}

/**
 * Append-only incremental parser. Re-parsing the whole accumulated document
 * on every streaming chunk is quadratic in the final reply length; this keeps
 * all but the trailing {@link UNSTABLE_TAIL_BLOCKS} blocks frozen and re-parses
 * only the source tail behind them.
 */
export class IncrementalMarkdownParser {
    private prevText = '';
    private tailStart = 0;
    private frozen: MarkdownSlice[] = [];
    private generation = 0;
    private cached: IncrementalMarkdownBlocks | null = null;

    constructor(private readonly parse: MarkdownParse = parseGfm) {}

    update(text: string): IncrementalMarkdownBlocks {
        if (this.cached !== null && text === this.prevText) return this.cached;
        if (!text.startsWith(this.prevText)) {
            this.prevText = '';
            this.tailStart = 0;
            this.frozen = [];
            this.generation += 1;
        }
        this.prevText = text;
        const base = this.tailStart;
        const blocks = this.parse(text.slice(base)).children;
        let firstUnstable = Math.max(0, blocks.length - UNSTABLE_TAIL_BLOCKS);
        if (firstUnstable > 0) {
            const cutEnd = blocks[firstUnstable - 1]?.position?.end.offset;
            if (cutEnd === undefined) {
                firstUnstable = 0;
            } else {
                for (const node of blocks.slice(0, firstUnstable)) {
                    this.frozen.push(sliceOf(node, base, this.frozen.length, text.length, false));
                }

                this.tailStart = base + cutEnd;
            }
        }
        const tail = blocks
            .slice(firstUnstable)
            .map((node, index, list) => sliceOf(node, base, index, text.length, index === list.length - 1));
        this.cached = { frozen: [...this.frozen], tail, generation: this.generation };
        return this.cached;
    }
}
