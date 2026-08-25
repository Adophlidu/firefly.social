'use client';

import { memo, type Ref } from 'react';

export function userMessageElementId(messageId: string): string {
    return `user-message-${messageId}`;
}

export function getMessageText(message: { parts: ReadonlyArray<{ type: string; text?: string }> }): string {
    return message.parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text ?? '')
        .join('\n');
}

interface UserMessageProps {
    message: { id: string; parts: ReadonlyArray<{ type: string; text?: string }> };
    ref?: Ref<HTMLDivElement>;
}

export const UserMessage = memo(function UserMessage({ message, ref }: UserMessageProps) {
    const text = getMessageText(message);
    if (!text) return null;

    return (
        <div ref={ref} id={userMessageElementId(message.id)} className="flex w-full flex-col items-end gap-1.5">
            <div className="bg-lightBg text-main max-w-[min(525px,82%)] min-w-0 rounded-[22px] px-4 py-2.5 text-base leading-6 [overflow-wrap:anywhere] break-words whitespace-pre-wrap">
                {text}
            </div>
        </div>
    );
});
