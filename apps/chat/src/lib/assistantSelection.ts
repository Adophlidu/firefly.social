/** Marks an assistant reply whose text can be quoted into the composer. */
export const ASSISTANT_MESSAGE_ATTRIBUTE = 'data-assistant-message';

/** Marks model reasoning (set by `ReasoningMarkdown`); it is not quotable. */
const REASONING_ATTRIBUTE = 'data-reasoning';

function closestAssistantMessage(node: Node | null): Element | null {
    const element = node instanceof Element ? node : (node?.parentElement ?? null);
    return element?.closest(`[${ASSISTANT_MESSAGE_ATTRIBUTE}]`) ?? null;
}

/**
 * The selected text when it lies inside a single assistant reply within
 * `container`; null for an empty selection, one that spans messages, reaches
 * outside a reply or touches its reasoning.
 */
export function getAssistantSelection(
    selection: Selection | null,
    container: Element,
): { text: string; range: Range } | null {
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
    const message = closestAssistantMessage(selection.anchorNode);
    if (!message || !container.contains(message)) return null;
    if (closestAssistantMessage(selection.focusNode) !== message) return null;
    const range = selection.getRangeAt(0);
    const reasoning = message.querySelectorAll(`[${REASONING_ATTRIBUTE}]`);
    if (Array.from(reasoning).some((element) => range.intersectsNode(element))) return null;
    const text = normalizeQuote(selection.toString());
    if (!text) return null;
    return { text, range };
}

/** Trim the edges and collapse runs of blank lines left by block elements. */
export function normalizeQuote(text: string): string {
    return text
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}
