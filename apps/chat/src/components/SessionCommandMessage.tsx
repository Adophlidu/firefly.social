'use client';

import { getMessageText, userMessageElementId, type UserMessageFilePart } from '@dimensiondev/ui/userMessageText';
import { useLingui } from '@lingui/react/macro';
import { memo, type Ref } from 'react';

interface SessionCommandMessageProps {
    message: { id: string; parts: readonly UserMessageFilePart[] };
    ref?: Ref<HTMLDivElement>;
}

/** A slash command the person ran, shown as a divider instead of a user bubble. */
export const SessionCommandMessage = memo(function SessionCommandMessage({ message, ref }: SessionCommandMessageProps) {
    const { t } = useLingui();
    const command = getMessageText(message);
    const caption = command === '/compact' ? t`Context compacted` : t`Context cleared`;

    return (
        <div
            ref={ref}
            id={userMessageElementId(message.id)}
            role="separator"
            aria-label={`${command} · ${caption}`}
            className="flex w-full select-none items-center gap-3 py-2"
        >
            <span className="h-px flex-1 bg-line" />
            <span className="flex items-center gap-2 text-xs leading-5 text-second">
                <code className="rounded-md border border-line bg-lightBg px-1.5 font-mono text-xs leading-5 text-main">
                    {command}
                </code>
                {caption}
            </span>
            <span className="h-px flex-1 bg-line" />
        </div>
    );
});
