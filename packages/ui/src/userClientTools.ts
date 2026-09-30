import { type ClientToolInvocation, splitMarkdownWithClientTools } from '#/fireflyUi.js';

/**
 * Client tools a user message may carry — the entity the user is asking about,
 * attached from a Firefly detail page. Identity / snapshot cards only: nothing
 * bound to a server-tool `ref` (price-chart, sandbox-preview).
 */
export const USER_CLIENT_TOOLS: ReadonlySet<string> = new Set([
    '@firefly/social-post',
    '@firefly/social-profile',
    '@firefly/channel-card',
    '@firefly/token-card',
    '@firefly/prediction-event',
    '@firefly/prediction-trader',
    '@firefly/article-card',
    '@firefly/wallet-card',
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

/** Compose the text a user turn sends: the attached card first, then what the user typed. */
export function composeUserMessageText(invocation: ClientToolInvocation | null, text: string): string {
    if (!invocation) return text;
    const comment = serializeClientToolInvocation(invocation);
    return text ? `${comment}\n\n${text}` : comment;
}

export interface UserMessageContent {
    /** The first allowlisted card in the message, if any. */
    invocation: ClientToolInvocation | null;
    /** The message text with every `firefly-ui` comment removed. */
    text: string;
}

export function splitUserMessageText(source: string): UserMessageContent {
    if (!source.includes('<!--')) return { invocation: null, text: source };
    let invocation: ClientToolInvocation | null = null;
    const text: string[] = [];
    for (const segment of splitMarkdownWithClientTools(source)) {
        if (segment.type === 'markdown') {
            text.push(segment.text);
            continue;
        }
        if (!invocation && isUserClientTool(segment.name)) {
            invocation = { name: segment.name, payload: segment.payload };
        }
    }
    return { invocation, text: text.join('').trim() };
}
