import type { EveMessage, SendTurnInput } from 'eve/client';

import type { OptimisticUserFilePart } from '#/lib/chatReducer.js';

type UserContent = Exclude<SendTurnInput['message'], string | undefined>;

export interface RegenerateTurn {
    readonly text: string;
    readonly files: readonly OptimisticUserFilePart[];
    readonly message: string | UserContent;
}

/**
 * The user turn that produced the latest reply, rebuilt for a resend. Its text
 * already carries any quote or context card, so it goes out verbatim.
 */
export function getRegenerateTurn(messages: readonly EveMessage[]): RegenerateTurn | null {
    const lastUser = messages.findLast((message) => message.role === 'user');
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
    if (files.length === 0) return { text, files, message: text };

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
    return { text, files, message: content };
}
