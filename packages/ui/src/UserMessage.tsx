'use client';

import { ChatFileChip } from '@dimensiondev/ui/ChatFileChip';
import { type ChatFilePreviewKind, chatFilePreviewKind } from '@dimensiondev/ui/chatFilePreview';
import { ChatQuote } from '@dimensiondev/ui/ChatQuote';
import { ClientToolCard } from '@dimensiondev/ui/ClientToolCard';
import { cn } from '@dimensiondev/utils/cn';
import { Fragment, memo, type Ref } from 'react';

import pulseCss from '#/ToolCallCard.module.css';
import { isUserMessagePending, type UserMessageMetadata } from '#/userMessagePending.js';
import {
    getMessageText,
    getUserFileParts,
    getUserImageParts,
    getUserMessageContent,
    userMessageElementId,
    type UserMessageFilePart,
} from '#/userMessageText.js';

export { isUserMessagePending, type UserMessageMetadata };
export { getMessageText, getUserImageParts, userMessageElementId, type UserMessageFilePart };

interface UserMessageProps {
    message: { id: string; parts: readonly UserMessageFilePart[]; metadata?: UserMessageMetadata };
    ref?: Ref<HTMLDivElement>;
    /** Called with the message id when its quote is clicked. */
    onQuoteClick?: (messageId: string, quote: string) => void;
    /** Opens an attachment in a previewer; omit to leave attachments inert. */
    onPreviewFile?: (file: { url: string; filename: string; kind: ChatFilePreviewKind }) => void;
}

export const UserMessage = memo(function UserMessage({ message, ref, onQuoteClick, onPreviewFile }: UserMessageProps) {
    const { text, invocation, quote } = getUserMessageContent(message);
    const images = getUserImageParts(message);
    const files = getUserFileParts(message);
    if (!text && !invocation && images.length === 0 && files.length === 0) return null;
    const pending = isUserMessagePending(message);

    return (
        <div
            ref={ref}
            id={userMessageElementId(message.id)}
            aria-busy={pending || undefined}
            className="flex w-full flex-col items-end gap-1.5"
        >
            {invocation ? (
                <div className={cn('w-[min(360px,82%)] [&>*]:!my-0', pending ? pulseCss.pulse : undefined)}>
                    <ClientToolCard name={invocation.name} payload={invocation.payload} compact />
                </div>
            ) : null}
            {images.length > 0 ? (
                <div
                    className={cn(
                        'flex max-w-[min(525px,82%)] flex-wrap justify-end gap-1.5',
                        pending ? pulseCss.pulse : undefined,
                    )}
                >
                    {images.map((image, index) => {
                        const thumbnail = (
                            // Blob and data URLs cannot go through next/image.
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={image.url}
                                alt={image.filename ?? ''}
                                className="max-h-48 max-w-[min(240px,100%)] rounded-2xl object-cover"
                            />
                        );
                        const key = `${image.url}-${index}`;
                        const url = image.url;
                        if (!onPreviewFile || !url) return <Fragment key={key}>{thumbnail}</Fragment>;
                        return (
                            <button
                                key={key}
                                type="button"
                                className="focus-visible:ring-main cursor-zoom-in rounded-2xl focus-visible:outline-none focus-visible:ring-2"
                                onClick={() => onPreviewFile({ url, filename: image.filename ?? '', kind: 'image' })}
                            >
                                {thumbnail}
                            </button>
                        );
                    })}
                </div>
            ) : null}
            {files.length > 0 ? (
                <div
                    className={cn(
                        'flex max-w-[min(525px,82%)] flex-wrap justify-end gap-1.5',
                        pending ? pulseCss.pulse : undefined,
                    )}
                >
                    {files.map((file, index) => {
                        const filename = file.filename ?? '';
                        const url = file.url;
                        const kind = chatFilePreviewKind(file.mediaType ?? '', filename);
                        const preview =
                            onPreviewFile && url && kind ? () => onPreviewFile({ url, filename, kind }) : undefined;
                        return <ChatFileChip key={`${filename}-${index}`} filename={filename} onClick={preview} />;
                    })}
                </div>
            ) : null}
            {quote ? (
                <ChatQuote
                    text={quote}
                    onClick={onQuoteClick ? () => onQuoteClick(message.id, quote) : undefined}
                    className={cn('max-w-[min(525px,82%)] px-1', pending ? pulseCss.pulse : undefined)}
                />
            ) : null}
            {text ? (
                <div
                    data-chat-user-text=""
                    className={cn(
                        'bg-lightBg text-main min-w-0 max-w-[min(525px,82%)] whitespace-pre-wrap break-words rounded-[22px] px-4 py-2.5 text-base leading-6 [overflow-wrap:anywhere]',
                        pending ? pulseCss.pulse : undefined,
                    )}
                >
                    {text}
                </div>
            ) : null}
        </div>
    );
});
