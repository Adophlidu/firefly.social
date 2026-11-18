'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ChatFileChip } from '@dimensiondev/ui/ChatFileChip';
import { type ChatFilePreviewKind, chatFilePreviewKind } from '@dimensiondev/ui/chatFilePreview';
import { ChatQuote } from '@dimensiondev/ui/ChatQuote';
import { ClientToolCard } from '@dimensiondev/ui/ClientToolCard';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { Fragment, memo, type Ref, useLayoutEffect, useRef, useState } from 'react';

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
            {invocation ? (
                // The attached card and the text share one bubble, the card inset on the page background.
                <div
                    className={cn(
                        'bg-lightBg flex w-[min(360px,82%)] flex-col rounded-[22px] p-1',
                        pending ? pulseCss.pulse : undefined,
                    )}
                >
                    <div className="[&>*]:!bg-primaryBottom [&>*]:!my-0 [&>*]:!max-w-none [&>*]:!rounded-[18px] [&>*]:!border-transparent">
                        <ClientToolCard name={invocation.name} payload={invocation.payload} compact />
                    </div>
                    {text ? <UserMessageText text={text} pending={false} inset /> : null}
                </div>
            ) : text ? (
                <UserMessageText text={text} pending={pending} />
            ) : null}
        </div>
    );
});

/** Long text is clamped to ten lines with a fade and a "Show more" toggle. */
function UserMessageText({ text, pending, inset }: { text: string; pending: boolean; inset?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [overflowing, setOverflowing] = useState(false);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || expanded) return;
        const measure = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, [expanded, text]);

    return (
        <div
            className={cn(
                'text-main flex min-w-0 flex-col',
                inset ? 'px-3 pb-1.5 pt-2' : 'bg-lightBg max-w-[min(525px,82%)] rounded-[22px] px-4 py-2.5',
                pending ? pulseCss.pulse : undefined,
            )}
        >
            <div
                ref={ref}
                data-chat-user-text=""
                className={cn('whitespace-pre-wrap break-words text-base leading-6 [overflow-wrap:anywhere]', {
                    'max-h-[15em] overflow-hidden': !expanded,
                    '[mask-image:linear-gradient(to_bottom,black_60%,transparent)]': !expanded && overflowing,
                })}
            >
                {text}
            </div>
            {overflowing || expanded ? (
                <button
                    type="button"
                    aria-expanded={expanded}
                    className="text-secondary hover:text-main mt-1 flex items-center gap-0.5 self-end text-sm font-medium leading-[18px]"
                    onClick={() => setExpanded((value) => !value)}
                >
                    {expanded ? <Trans>Show less</Trans> : <Trans>Show more</Trans>}
                    <ChevronDownIcon
                        width={14}
                        height={14}
                        className={cn('transition-transform', { 'rotate-180': expanded })}
                    />
                </button>
            ) : null}
        </div>
    );
}
