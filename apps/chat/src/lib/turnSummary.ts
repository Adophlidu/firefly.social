import type { EveMessage, EveMessagePart } from 'eve/client';

type TextPart = Extract<EveMessagePart, { type: 'text' }>;

const MAX_SUMMARY_LENGTH = 140;

/** Collapses runs of whitespace (including newlines) into single spaces. */
function collapseWhitespace(text: string): string {
    return text.replace(/\s+/g, ' ').trim();
}

/**
 * Same approach as apps/web `getArticleExcerpt.stripMarkdownSyntax`: toast
 * bodies are plain text, so bold/italic/link markers must not leak through.
 */
function stripMarkdownSyntax(text: string): string {
    return text
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/`{1,3}([^`]+)`{1,3}/g, '$1')
        .replace(/(\*\*|__)(.*?)\1/g, '$2')
        .replace(/(\*|_)(.*?)\1/g, '$2')
        .replace(/^>\s+/gm, '')
        .replace(/^[-*+]\s+/gm, '')
        .replace(/^\d+\.\s+/gm, '');
}

/**
 * One-line preview of an assistant turn for a browser notification body.
 * Joins the message's rendered text parts, strips markdown, collapses
 * whitespace, and clamps to a notification-friendly length. Returns '' when
 * the turn produced no text (e.g. tool-only output), so callers can skip
 * notifying.
 */
export function extractAssistantSummary(message: EveMessage | undefined): string {
    if (!message || message.role !== 'assistant') return '';

    const text = message.parts
        .filter((part): part is TextPart => part.type === 'text')
        .map((part) => part.text)
        .join(' ');

    const collapsed = collapseWhitespace(stripMarkdownSyntax(text));
    if (collapsed.length <= MAX_SUMMARY_LENGTH) return collapsed;
    return `${collapsed.slice(0, MAX_SUMMARY_LENGTH).trimEnd()}…`;
}

/**
 * True when a turn just finished this render: it was busy, now it is not.
 * `armed` gates out the initial mount and resumed-history settle — callers
 * arm only after observing a fresh idle→busy transition in this session.
 */
export function shouldNotifyOnTurnEnd(armed: boolean, previousBusy: boolean, currentBusy: boolean): boolean {
    return armed && previousBusy && !currentBusy;
}
