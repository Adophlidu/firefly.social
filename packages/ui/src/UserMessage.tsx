'use client';

import { memo, type Ref } from 'react';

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

export function getMessageText(message: { parts: readonly UserMessageFilePart[] }): string {
    return message.parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text ?? '')
        .join('\n');
}

export function getUserImageParts(message: { parts: readonly UserMessageFilePart[] }): UserMessageFilePart[] {
    return message.parts.filter(
        (part) => part.type === 'file' && Boolean(part.url) && (part.mediaType ?? '').startsWith('image/'),
    );
}

interface UserMessageProps {
    message: { id: string; parts: readonly UserMessageFilePart[] };
    ref?: Ref<HTMLDivElement>;
}

export const UserMessage = memo(function UserMessage({ message, ref }: UserMessageProps) {
    const text = getMessageText(message);
    const images = getUserImageParts(message);
    if (!text && images.length === 0) return null;

    return (
        <div ref={ref} id={userMessageElementId(message.id)} className="flex w-full flex-col items-end gap-1.5">
            {images.length > 0 ? (
                <div className="flex max-w-[min(525px,82%)] flex-wrap justify-end gap-1.5">
                    {images.map((image, index) => (
                        // Blob and data URLs cannot go through next/image.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            key={`${image.url}-${index}`}
                            src={image.url}
                            alt={image.filename ?? ''}
                            className="max-h-48 max-w-[min(240px,100%)] rounded-2xl object-cover"
                        />
                    ))}
                </div>
            ) : null}
            {text ? (
                <div className="bg-lightBg text-main max-w-[min(525px,82%)] min-w-0 rounded-[22px] px-4 py-2.5 text-base leading-6 [overflow-wrap:anywhere] break-words whitespace-pre-wrap">
                    {text}
                </div>
            ) : null}
        </div>
    );
});
