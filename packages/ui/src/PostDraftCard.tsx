'use client';

import { useCopyText } from '@dimensiondev/hooks/useCopyText';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { CardSurface } from '@dimensiondev/ui/CardSurface';
import { SocialEntitySourceIcon } from '@dimensiondev/ui/SocialEntityCardLink';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { CLIENT_CARD_SHELL, ClientCardBadge, ClientCardHeader } from '#/ClientCard.js';
import { countPostDraft, type PostDraftCardData, type PostDraftPlatform } from '#/postDraftCardData.js';

export type { PostDraftCardData, PostDraftPlatform } from '#/postDraftCardData.js';
export { countPostDraft, parsePostDraftCardPayload } from '#/postDraftCardData.js';

const PLATFORM_NAME: Record<PostDraftPlatform, string> = {
    farcaster: 'Farcaster',
    lens: 'Lens',
    twitter: 'X',
    bsky: 'Bluesky',
};

export interface PostDraftCardProps {
    data: PostDraftCardData;
    /** Shows "Edit & publish", which hands the text to the host's composer. The card never posts by itself. */
    onOpenComposer?: (text: string) => void;
    className?: string;
}

/** An unsent post the agent wrote: the text, its length against the network's limit, Copy and Edit & publish. */
export const PostDraftCard = memo(function PostDraftCard({ data, onOpenComposer, className }: PostDraftCardProps) {
    const { text, platform, title } = data;
    const count = countPostDraft(text, platform);
    const [copied, copy] = useCopyText(text);

    return (
        <CardSurface className={cn(CLIENT_CARD_SHELL, className)}>
            <ClientCardHeader
                title={title ?? <Trans>Draft</Trans>}
                subtitle={
                    platform ? (
                        <span className="inline-flex items-center gap-1">
                            <SocialEntitySourceIcon source={platform} />
                            {PLATFORM_NAME[platform]}
                        </span>
                    ) : undefined
                }
                trailing={
                    title ? (
                        <ClientCardBadge>
                            <Trans>Draft</Trans>
                        </ClientCardBadge>
                    ) : undefined
                }
            />

            <div className="text-main mt-2 whitespace-pre-wrap break-words text-sm leading-5">{text}</div>

            <div
                className={cn(
                    'mt-2 flex items-center gap-1.5 text-xs tabular-nums leading-4',
                    count.over ? 'text-fail' : 'text-second',
                )}
            >
                <span>{count.limit === undefined ? count.length : `${count.length}/${count.limit}`}</span>
                {count.over && platform ? (
                    <span>
                        <Trans>Over the {PLATFORM_NAME[platform]} limit</Trans>
                    </span>
                ) : null}
            </div>

            <div className="mt-3 flex gap-2">
                <ActionButton variant="secondary" aria-live="polite" onClick={() => copy()}>
                    {copied ? (
                        <CheckIcon width={16} height={16} className="text-success" />
                    ) : (
                        <CopyIcon width={16} height={16} />
                    )}
                    {copied ? <Trans>Copied</Trans> : <Trans>Copy</Trans>}
                </ActionButton>
                {onOpenComposer ? (
                    <ActionButton onClick={() => onOpenComposer(text)}>
                        <EditIcon width={16} height={16} />
                        <Trans>Edit & publish</Trans>
                    </ActionButton>
                ) : null}
            </div>
        </CardSurface>
    );
});
