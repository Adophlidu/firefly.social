/** Marks an assistant reply whose text can be quoted into the composer. */
export const ASSISTANT_MESSAGE_ATTRIBUTE = 'data-assistant-message';

/**
 * Marks the reply text inside an assistant message (set by `AssistantMessage`);
 * the Worked fold, reasoning and tool cards around it are not quotable.
 */
export const ASSISTANT_REPLY_ATTRIBUTE = 'data-assistant-reply';

/** The non-empty text nodes `range` actually selects, with only their selected slice. */
function selectedTextNodes(range: Range): Text[] {
    const root = range.commonAncestorContainer;
    const nodes: Text[] = [];
    const visit = (node: Text) => {
        const start = node === range.startContainer ? range.startOffset : 0;
        const end = node === range.endContainer ? range.endOffset : node.data.length;
        if (node.data.slice(start, end).trim()) nodes.push(node);
    };
    if (root instanceof Text) {
        visit(root);
        return nodes;
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (range.intersectsNode(node)) visit(node as Text);
    }
    return nodes;
}

/**
 * The selected text when every selected character lies in the reply text of a
 * single assistant message within `container`; null for an empty selection,
 * one that spans messages, or one that touches anything but the reply (the
 * Worked fold, reasoning, tool cards, the action bar).
 */
export function getAssistantSelection(
    selection: Selection | null,
    container: Element,
): { text: string; range: Range } | null {
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    let message: Element | null = null;
    for (const node of selectedTextNodes(range)) {
        const reply = node.parentElement?.closest(`[${ASSISTANT_REPLY_ATTRIBUTE}]`);
        const owner = reply?.closest(`[${ASSISTANT_MESSAGE_ATTRIBUTE}]`);
        if (!owner || (message && owner !== message)) return null;
        message = owner;
    }
    if (!message || !container.contains(message)) return null;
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
