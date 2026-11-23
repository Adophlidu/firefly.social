import type { ChatMessage, ChatMessagePart } from '@dimensiondev/ui/chatToolTypes';
import { formatLocalTime } from '@dimensiondev/ui/formatLocalTime';
import { stripOpenUiBlocks } from '@dimensiondev/ui/openui/splitOpenUiBlocks';

type TextPart = Extract<ChatMessagePart, { type: 'text' }>;

const MAX_SUMMARY_LENGTH = 140;

const TIME_TAG = /<time\s+datetime="([^"]+)"\s*>(.*?)<\/time\s*>/gis;
const STRAY_INLINE_TAG = /<\/?(?:time|data)(?:\s+[a-z-]+="[^"]*")*\s*>/gi;

const TABLE_DELIMITER_ROW = /^ {0,3}\|?(?:[ \t]*:?-+:?[ \t]*\|)+(?:[ \t]*:?-+:?[ \t]*)?$/;
const FOOTNOTE_DEFINITION = /^\[\^[^\]\n]+\]:.*(?:\n {4}.*)*$/gm;
const FOOTNOTE_MARKER = /\[\^[^\]\s]+\]/g;
const CODE_FENCE_LINE = /^ {0,3}(?:`{3,}[^`\n]*|~{3,}.*)$/gm;
const THEMATIC_BREAK = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/gm;
/** Underscores only delimit emphasis at word boundaries, so `foo_bar_baz` is not italic. */
const UNDERSCORE_EMPHASIS = /(?<![\p{L}\p{N}_])(__?)(?=\S)(.*?\S)\1(?![\p{L}\p{N}_])/gu;
const TASK_LIST_BOX = /^[ \t]*(?:[-*+]|\d+\.)[ \t]+\[[ xX]\][ \t]+/gm;

/** Collapses runs of whitespace (including newlines) into single spaces. */
function collapseWhitespace(text: string): string {
    return text.replace(/\s+/g, ' ').trim();
}

function tableRowText(line: string): string {
    return line
        .trim()
        .replace(/^\||\|$/g, '')
        .split(/(?<!\\)\|/)
        .map((cell) => cell.trim().replace(/\\\|/g, '|'))
        .join(' ');
}

/**
 * GFM tables as their cell text. Only lines anchored by a delimiter row count,
 * so a `|` in ordinary prose stays.
 */
function flattenTables(text: string): string {
    const lines = text.split('\n');
    const output: string[] = [];
    let inTable = false;
    for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index]!;
        if (line.trim() && TABLE_DELIMITER_ROW.test(lines[index + 1] ?? '')) {
            output.push(tableRowText(line));
            index += 1;
            inTable = true;
        } else if (inTable && line.includes('|')) {
            output.push(tableRowText(line));
        } else {
            inTable = false;
            output.push(line);
        }
    }

    return output.join('\n');
}

/**
 * Same approach as apps/web `getArticleExcerpt.stripMarkdownSyntax`: toast
 * bodies are plain text, so bold/italic/link markers must not leak through.
 */
function stripMarkdownSyntax(text: string): string {
    return flattenTables(text)
        .replace(FOOTNOTE_DEFINITION, '')
        .replace(FOOTNOTE_MARKER, '')
        .replace(CODE_FENCE_LINE, '')
        .replace(THEMATIC_BREAK, '')
        .replace(TASK_LIST_BOX, '')
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/`{1,3}([^`]+)`{1,3}/g, '$1')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(UNDERSCORE_EMPHASIS, '$2')
        .replace(/~~(.+?)~~/g, '$1')
        .replace(/^>\s+/gm, '')
        .replace(/^[-*+]\s+/gm, '')
        .replace(/^\d+\.\s+/gm, '');
}

/**
 * The agent's `<time>` and `<data>` tags as plain text. The markdown renderer
 * folds them into components (see `@dimensiondev/ui/inlineTags`), which a
 * toast body does not have: a time becomes the viewer's local time, as in the
 * chat body, and an amount keeps the USD text the agent wrote.
 */
function resolveInlineTags(text: string, locale: string): string {
    return text
        .replace(TIME_TAG, (_match, dateTime: string, inner: string) => {
            const instant = new Date(dateTime);
            return Number.isNaN(instant.getTime()) ? inner : formatLocalTime(instant, locale);
        })
        .replace(STRAY_INLINE_TAG, '');
}

/**
 * One-line preview of an assistant turn for a browser notification body.
 * Joins the message's rendered text parts, resolves inline tags, strips
 * markdown, collapses whitespace, and clamps to a notification-friendly
 * length. Returns '' when the turn produced no text (e.g. tool-only output),
 * so callers can skip notifying.
 */
export function extractAssistantSummary(message: ChatMessage | undefined, locale: string): string {
    if (!message || message.role !== 'assistant') return '';

    const text = message.parts
        .filter((part): part is TextPart => part.type === 'text')
        .map((part) => part.text)
        .join('\n\n');

    // An OpenUI program is not something to read out: only the prose around it is.
    const collapsed = collapseWhitespace(stripMarkdownSyntax(resolveInlineTags(stripOpenUiBlocks(text), locale)));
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
