import { type ClientToolInvocation, splitMarkdownWithClientTools } from '#/fireflyUi.js';

export type { ClientToolInvocation } from '#/fireflyUi.js';

/**
 * Client tools a user message may carry — the entity the user is asking about,
 * attached from a Firefly detail page. Identity / snapshot cards only: nothing
 * bound to a server-tool `ref` (price-chart, sandbox-preview).
 */
export const USER_CLIENT_TOOLS: ReadonlySet<string> = new Set([
    '@firefly/social-post',
    '@firefly/social-profile',
    '@firefly/social-channel',
    '@firefly/token-card',
    '@firefly/prediction-event',
    '@firefly/prediction-trader',
    '@firefly/article-card',
    '@firefly/wallet-card',
    '@firefly/perps-card',
]);

export function isUserClientTool(name: string): boolean {
    return USER_CLIENT_TOOLS.has(name);
}

/**
 * Render an invocation as a `firefly-ui` comment. HTML comments can't contain
 * `--`, and post text can, so every `-` that starts a `--` run is written as
 * the JSON escape `-`; `JSON.parse` restores it. A `--` can only occur
 * inside a JSON string, so the escape is always valid there.
 */
export function serializeClientToolInvocation({ name, payload }: ClientToolInvocation): string {
    const json = JSON.stringify(payload).replace(/-(?=-)/g, '\\u002d');
    return `<!-- firefly-ui\n\`\`\`${name}\n${json}\n\`\`\`\n-->`;
}

const QUOTE_OPEN = '<!-- firefly-quote -->';
const QUOTE_CLOSE = '<!-- /firefly-quote -->';
const QUOTE_PATTERN = /(?:^|\n)<!-- firefly-quote -->\n([\s\S]*?)\n<!-- \/firefly-quote -->(?=\n|$)/;

/**
 * A quoted excerpt as a markdown blockquote between marker comments, so the
 * model reads a plain quote and the UI can lift it back out. Every line gets
 * a `>` prefix, so the quoted text can never close the block early.
 */
export function serializeQuote(quote: string): string {
    const lines = quote.split('\n').map((line) => (line ? `> ${line}` : '>'));
    return `${QUOTE_OPEN}\n${lines.join('\n')}\n${QUOTE_CLOSE}`;
}

/** Compose the text a user turn sends: the attached card first, then the quote, then what the user typed. */
export function composeUserMessageText(
    invocation: ClientToolInvocation | null,
    text: string,
    quote: string | null = null,
): string {
    return [invocation ? serializeClientToolInvocation(invocation) : '', quote ? serializeQuote(quote) : '', text]
        .filter(Boolean)
        .join('\n\n');
}

export interface UserMessageContent {
    /** The first allowlisted card in the message, if any. */
    invocation: ClientToolInvocation | null;
    /** The excerpt the user is asking about, if any. */
    quote: string | null;
    /** The message text with every `firefly-ui` comment and the quote removed. */
    text: string;
}

export function splitUserMessageText(source: string): UserMessageContent {
    if (!source.includes('<!--')) return { invocation: null, quote: null, text: source };
    let quote: string | null = null;
    let rest = source;
    const match = QUOTE_PATTERN.exec(source);
    if (match) {
        quote = match[1]
            .split('\n')
            .map((line) => line.replace(/^> ?/, ''))
            .join('\n');
        rest = source.slice(0, match.index) + source.slice(match.index + match[0].length);
    }
    let invocation: ClientToolInvocation | null = null;
    const text: string[] = [];
    for (const segment of splitMarkdownWithClientTools(rest)) {
        if (segment.type === 'markdown') {
            text.push(segment.text);
            continue;
        }
        if (!invocation && isUserClientTool(segment.name)) {
            invocation = { name: segment.name, payload: segment.payload };
        }
    }
    return { invocation, quote, text: text.join('').trim() };
}

/**
 * Validate an untrusted `{ name, payload }` (e.g. from the host page) as a card
 * a user message may carry. Goes through the same serializer + catalog parser
 * the message itself will, so what passes here is exactly what renders.
 */
export function toUserClientToolInvocation(value: unknown): ClientToolInvocation | null {
    if (typeof value !== 'object' || value === null) return null;
    const { name, payload } = value as { name?: unknown; payload?: unknown };
    if (typeof name !== 'string' || !isUserClientTool(name)) return null;
    if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return null;
    return splitUserMessageText(serializeClientToolInvocation({ name, payload: payload as Record<string, unknown> }))
        .invocation;
}

function stringField(payload: Record<string, unknown>, key: string): string | undefined {
    const value = payload[key];
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/** A short plain-text label for a card, for places that only show text (quick nav, titles). */
export function clientToolLabel({ name, payload }: ClientToolInvocation): string {
    if (name === '@firefly/social-post') {
        const author = payload.author as Record<string, unknown> | undefined;
        const who = author ? stringField(author, 'displayName') : undefined;
        const text = stringField(payload, 'text');
        return [who, text].filter(Boolean).join(': ') || 'Post';
    }
    if (name === '@firefly/social-profile') return stringField(payload, 'displayName') ?? 'Profile';
    if (name === '@firefly/social-channel') return stringField(payload, 'name') ?? 'Channel';
    return (
        stringField(payload, 'symbol') ??
        stringField(payload, 'coin') ??
        stringField(payload, 'coingecko_id') ??
        stringField(payload, 'id') ??
        stringField(payload, 'address') ??
        name.replace('@firefly/', '')
    );
}
