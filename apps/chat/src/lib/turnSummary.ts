import type { EveMessage, EveMessagePart } from 'eve/client';

type TextPart = Extract<EveMessagePart, { type: 'text' }>;

const MAX_SUMMARY_LENGTH = 140;

/** Collapses runs of whitespace (including newlines) into single spaces. */
function collapseWhitespace(text: string): string {
    return text.replace(/\s+/g, ' ').trim();
}

/**
 * One-line preview of an assistant turn for a browser notification body.
 * Joins the message's rendered text parts, collapses whitespace, and clamps
 * to a notification-friendly length. Returns '' when the turn produced no
 * text (e.g. tool-only output), so callers can skip notifying.
 */
export function extractAssistantSummary(message: EveMessage | undefined): string {
    if (!message || message.role !== 'assistant') return '';

    const text = message.parts
        .filter((part): part is TextPart => part.type === 'text')
        .map((part) => part.text)
        .join(' ');

    const collapsed = collapseWhitespace(text);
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
