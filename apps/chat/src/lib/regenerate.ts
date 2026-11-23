import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import type { MessagePart } from 'eve/client';

import { isFailedSubmission, type OptimisticUserFilePart } from '#/lib/chatMessages.js';

type UserContent = MessagePart[];

/** Rides along with the resend only; eve never persists client context. */
export const REGENERATE_CLIENT_CONTEXT =
    'The user asked to regenerate the previous reply. Answer their latest message again from scratch, without repeating or referring to your earlier answer to it.';

export interface RegenerateTurn {
    readonly text: string;
    readonly files: readonly OptimisticUserFilePart[];
    readonly message: string | UserContent;
    /** The turn being replaced, retired on the backend once the resend is accepted. */
    readonly turnId: string | undefined;
    /** The replaced user message and every message after it, hidden while the new reply streams. */
    readonly hiddenIds: ReadonlySet<string>;
}

/**
 * The user turn that produced the latest reply, rebuilt for a resend. Its text
 * already carries any quote or context card, so it goes out verbatim.
 */
export function getRegenerateTurn(thread: readonly ChatMessage[]): RegenerateTurn | null {
    // A failed send never reached the agent, so it is not the turn behind the latest reply.
    const messages = thread.filter((message) => !isFailedSubmission(message));
    const lastUserIndex = messages.findLastIndex((message) => message.role === 'user');
    const lastUser = messages[lastUserIndex];
    if (!lastUser) return null;

    const text = lastUser.parts
        .flatMap((part) => (part.type === 'text' ? [part.text] : []))
        .join('\n')
        .trim();
    const files: OptimisticUserFilePart[] = lastUser.parts.flatMap((part) =>
        part.type === 'file' && part.url
            ? [{ mediaType: part.mediaType, url: part.url, filename: part.filename, size: part.size }]
            : [],
    );
    if (!text && files.length === 0) return null;

    const replaced = messages.slice(lastUserIndex);
    const turnId = replaced.find((message) => message.metadata?.turnId)?.metadata?.turnId;
    const hiddenIds = new Set(replaced.map((message) => message.id));
    if (files.length === 0) return { text, files, message: text, turnId, hiddenIds };

    const content: UserContent = [];
    if (text) content.push({ type: 'text', text });

    for (const file of files) {
        content.push({
            type: 'file',
            data: file.url,
            mediaType: file.mediaType,
            ...(file.filename ? { filename: file.filename } : {}),
        });
    }

    return { text, files, message: content, turnId, hiddenIds };
}
