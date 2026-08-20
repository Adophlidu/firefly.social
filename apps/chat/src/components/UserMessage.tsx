'use client';

import { MessageActions } from '@dimensiondev/ui/MessageActions';
import type { EveMessage } from 'eve/client';
import { memo, type Ref } from 'react';

import { getMessageText, userMessageElementId } from '#/lib/userTurns.js';

interface UserMessageProps {
    message: EveMessage;
    ref?: Ref<HTMLDivElement>;
}

export const UserMessage = memo(function UserMessage({ message, ref }: UserMessageProps) {
    const text = getMessageText(message);
    if (!text) return null;

    return (
        <div ref={ref} id={userMessageElementId(message.id)} className="flex w-full flex-col items-end gap-1.5">
            <div className="min-w-0 max-w-[min(525px,82%)] whitespace-pre-wrap break-words rounded-[22px] bg-lightBg px-4 py-2.5 text-base leading-6 text-main [overflow-wrap:anywhere]">
                {text}
            </div>
            <MessageActions text={text} copyLabel="Copy" copiedLabel="Copied" className="-mr-1.5" />
        </div>
    );
});
