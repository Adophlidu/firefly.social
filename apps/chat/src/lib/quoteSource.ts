import { ASSISTANT_MESSAGE_ATTRIBUTE } from '#/lib/assistantSelection.js';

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
        for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node as Text);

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

const QUOTE_HIGHLIGHT_NAME = 'chat-quote-source';
const QUOTE_HIGHLIGHT_MS = 2000;
let clearHighlightTimer: ReturnType<typeof setTimeout> | undefined;

/** Paints `range` once through the CSS Custom Highlight API, leaving the DOM untouched; a no-op where it is unsupported. */
export function flashQuoteHighlight(range: Range) {
    if (typeof CSS === 'undefined' || !('highlights' in CSS) || typeof Highlight === 'undefined') return;
    clearTimeout(clearHighlightTimer);
    CSS.highlights.set(QUOTE_HIGHLIGHT_NAME, new Highlight(range));
    clearHighlightTimer = setTimeout(() => CSS.highlights.delete(QUOTE_HIGHLIGHT_NAME), QUOTE_HIGHLIGHT_MS);
}
