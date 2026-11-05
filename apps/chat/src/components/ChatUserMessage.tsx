'use client';

import { UserMessage } from '@dimensiondev/ui/UserMessage';
import { type ComponentProps, memo } from 'react';

import { useResolvedArtifactFiles } from '#/hooks/useResolvedArtifactFiles.js';

/** `UserMessage` with library attachments loaded through the agent's authenticated content route. */
export const ChatUserMessage = memo(function ChatUserMessage({
    message,
    ...props
}: ComponentProps<typeof UserMessage>) {
    return <UserMessage {...props} message={useResolvedArtifactFiles(message)} />;
});
