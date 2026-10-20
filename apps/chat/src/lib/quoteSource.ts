import { ASSISTANT_MESSAGE_ATTRIBUTE, ASSISTANT_REPLY_ATTRIBUTE } from '#/lib/assistantSelection.js';

export interface QuoteSpan {
    startIndex: number;
    startOffset: number;
    endIndex: number;
    /** Exclusive, within `texts[endIndex]`. */
    endOffset: number;
}

/**
 * Where `quote` sits across consecutive text chunks, ignoring whitespace: a
 * selection's `toString()` adds or drops line breaks at block boundaries, so
 * only the visible characters are compared.
 */
export function locateQuote(texts: readonly string[], quote: string): QuoteSpan | null {
    const needle = quote.replace(/\s+/g, '');
    if (!needle) return null;

    let haystack = '';
    // For each compacted character, the chunk and offset it came from.
    const origins: Array<[number, number]> = [];
    texts.forEach((text, index) => {
        for (let offset = 0; offset < text.length; offset += 1) {
            if (/\s/.test(text[offset])) continue;
            haystack += text[offset];
            origins.push([index, offset]);
        }
    });

    const start = haystack.indexOf(needle);
    if (start === -1) return null;
    const [startIndex, startOffset] = origins[start];
    const [endIndex, lastOffset] = origins[start + needle.length - 1];
    return { startIndex, startOffset, endIndex, endOffset: lastOffset + 1 };
}

/** The quoted text in the nearest assistant reply above `userMessage`. */
export function findQuoteSourceRange(userMessage: Element, container: Element, quote: string): Range | null {
    const replies = Array.from(container.querySelectorAll(`[${ASSISTANT_MESSAGE_ATTRIBUTE}]`))
        // Messages never nest, so the position is exactly FOLLOWING or PRECEDING.
        .filter((reply) => reply.compareDocumentPosition(userMessage) === Node.DOCUMENT_POSITION_FOLLOWING)
        .reverse();

    for (const reply of replies) {
        const nodes: Text[] = [];
        const walker = document.createTreeWalker(reply, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            // Quotes only come from the reply text, never the Worked fold or tool cards.
            if (node.parentElement?.closest(`[${ASSISTANT_REPLY_ATTRIBUTE}]`)) nodes.push(node as Text);
        }

        const span = locateQuote(
            nodes.map((node) => node.data),
            quote,
        );
        if (!span) continue;
        const range = document.createRange();
        range.setStart(nodes[span.startIndex], span.startOffset);
        range.setEnd(nodes[span.endIndex], span.endOffset);
        return range;
    }
    return null;
}

export interface HighlightRect {
    top: number;
    left: number;
    width: number;
    height: number;
}

/**
 * Joins the fragments `Range.getClientRects()` returns for one line (one per
 * inline element) into a single box, so each line paints as one rounded block.
 */
export function mergeLineRects(rects: readonly HighlightRect[]): HighlightRect[] {
    const sorted = rects
        .filter((rect) => rect.width > 0 && rect.height > 0)
        .sort((a, b) => a.top - b.top || a.left - b.left);
    const lines: HighlightRect[] = [];
    for (const rect of sorted) {
        const line = lines.at(-1);
        const overlap = line
            ? Math.min(line.top + line.height, rect.top + rect.height) - Math.max(line.top, rect.top)
            : 0;
        if (!line || overlap < Math.min(line.height, rect.height) / 2) {
            lines.push({ ...rect });
            continue;
        }
        const top = Math.min(line.top, rect.top);
        const left = Math.min(line.left, rect.left);
        line.height = Math.max(line.top + line.height, rect.top + rect.height) - top;
        line.width = Math.max(line.left + line.width, rect.left + rect.width) - left;
        line.top = top;
        line.left = left;
    }
    return lines;
}

/** The line boxes of `range`, relative to `origin`'s top-left corner. */
export function getRangeLineRects(range: Range, origin: Element): HighlightRect[] {
    const base = origin.getBoundingClientRect();
    return mergeLineRects(
        Array.from(range.getClientRects(), (rect) => ({
            top: rect.top - base.top,
            left: rect.left - base.left,
            width: rect.width,
            height: rect.height,
        })),
    );
}
