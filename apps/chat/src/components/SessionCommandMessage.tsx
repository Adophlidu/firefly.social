'use client';

import { getMessageText, userMessageElementId, type UserMessageFilePart } from '@dimensiondev/ui/userMessageText';
import { memo, type Ref } from 'react';

interface SessionCommandMessageProps {
    message: { id: string; parts: readonly UserMessageFilePart[] };
    ref?: Ref<HTMLDivElement>;
}

/** A slash command the person ran, shown as a link instead of a user bubble. */
export const SessionCommandMessage = memo(function SessionCommandMessage({ message, ref }: SessionCommandMessageProps) {
    return (
        <div ref={ref} id={userMessageElementId(message.id)} className="flex w-full justify-end">
            <span className="px-4 py-2.5 text-base leading-6 text-link underline underline-offset-2">
                {getMessageText(message)}
            </span>
        </div>
    );
});
