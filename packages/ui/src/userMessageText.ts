import type { ClientToolInvocation } from '#/fireflyUi.js';
import { splitUserMessageText, type UserMessageContent } from '#/userClientTools.js';

export function userMessageElementId(messageId: string): string {
    return `user-message-${messageId}`;
}

export interface UserMessageFilePart {
    readonly type: string;
    readonly text?: string;
    readonly mediaType?: string;
    readonly url?: string;
    readonly filename?: string;
}

/** The typed text plus the attached entity card of a user message. */
export function getUserMessageContent(message: { parts: readonly UserMessageFilePart[] }): UserMessageContent {
    const raw = message.parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text ?? '')
        .join('\n');
    return splitUserMessageText(raw);
}

/** What the user typed, without an attached entity card's `firefly-ui` comment. */
export function getMessageText(message: { parts: readonly UserMessageFilePart[] }): string {
    return getUserMessageContent(message).text;
}

/** The entity card attached to a user message, if any. */
export function getMessageClientTool(message: { parts: readonly UserMessageFilePart[] }): ClientToolInvocation | null {
    return getUserMessageContent(message).invocation;
}

export function getUserImageParts(message: { parts: readonly UserMessageFilePart[] }): UserMessageFilePart[] {
    return message.parts.filter(
        (part) => part.type === 'file' && Boolean(part.url) && (part.mediaType ?? '').startsWith('image/'),
    );
}

/** Attachments shown as file chips: everything getUserImageParts cannot render as a thumbnail. */
export function getUserFileParts(message: { parts: readonly UserMessageFilePart[] }): UserMessageFilePart[] {
    return message.parts.filter(
        (part) => part.type === 'file' && (!part.url || !(part.mediaType ?? '').startsWith('image/')),
    );
}
