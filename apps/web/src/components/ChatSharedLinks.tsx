'use client';

import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import { memo } from 'react';

import { CHAT_SHARES_QUERY_KEY, useChatShares } from '#/hooks/useChatSessions.js';
import { useCopyText } from '#/hooks/useCopyText.js';
import { type ChatShareRow, revokeChatShare } from '#/libs/ChatSessionsApi.js';

/** Same public URL apps/chat mints when sharing (apps/chat/src/lib/shareUrl.ts). */
function buildShareUrl(shareId: string) {
    return `${SITE_URL_OFFICIAL}/chat/share/${encodeURIComponent(shareId)}`;
}

/** Each row holds its own copied state, so only the clicked link shows the check. */
const CopyShareLinkButton = memo(function CopyShareLinkButton({ url }: { url: string }) {
    const { t } = useLingui();
    const [copied, copy] = useCopyText('');
    return (
        <IconButton
            icon={copied ? CheckIcon : CopyIcon}
            label={copied ? t`Copied` : t`Copy link`}
            iconProps={copied ? { className: 'text-success' } : undefined}
            className="text-second"
            onClick={() => copy(url)}
        />
    );
});

/** The Shared chats list in chat settings' Privacy section: copy, open or revoke a public link. */
export const ChatSharedLinks = memo(function ChatSharedLinks({ enabled }: { enabled: boolean }) {
    const { t, i18n } = useLingui();
    const queryClient = useQueryClient();
    const { data: shares, isError, isFetching, refetch } = useChatShares(enabled);

    const handleRevoke = (shareId: string) => {
        queryClient.setQueryData<ChatShareRow[]>(CHAT_SHARES_QUERY_KEY, (current) =>
            current?.filter((share) => share.shareId !== shareId),
        );
        void revokeChatShare(shareId).catch(() => {
            // a failed revoke leaves the link live, so bring it back on the next read
            void queryClient.invalidateQueries({ queryKey: CHAT_SHARES_QUERY_KEY });
        });
    };

    if (shares === undefined && isError && !isFetching) {
        return (
            <div className="flex flex-col items-center justify-center gap-4 py-10">
                <AlertCircleIcon width={40} height={40} className="text-third" />
                <p className="text-sm font-semibold text-third">
                    <Trans>Failed to load shared chats.</Trans>
                </p>
                <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                    <Trans>Retry</Trans>
                </ActionButton>
            </div>
        );
    }

    if (shares === undefined) {
        return (
            <div className="flex items-center justify-center py-10">
                <LoadingIcon size="lg" className="text-second" />
            </div>
        );
    }

    if (shares.length === 0) {
        return (
            <div className="flex items-center justify-center py-10">
                <NoResultsFallback
                    icon={<ShareIcon width={40} height={40} className="text-third" />}
                    message={t`No shared chats.`}
                />
            </div>
        );
    }

    return (
        <ul className="-mx-3 flex flex-col gap-0.5 pt-2">
            {shares.map((share) => {
                const url = buildShareUrl(share.shareId);
                return (
                    <li
                        key={share.shareId}
                        className="flex min-h-12 items-center gap-2 rounded-xl px-3 py-1.5 hover:bg-lightBg"
                    >
                        <span className="min-w-0 flex-1 truncate text-sm text-main">
                            {share.title ?? t`New conversation`}
                        </span>
                        <span className="shrink-0 whitespace-nowrap text-xs text-second">
                            {formatRelativeTime(share.createdAt, { locale: i18n.locale })}
                        </span>
                        <div className="flex shrink-0 items-center">
                            <CopyShareLinkButton url={url} />
                            <IconButton
                                icon={ExternalLinkIcon}
                                label={t`Open link`}
                                className="text-second"
                                onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
                            />
                            <IconButton
                                icon={DeleteIcon}
                                label={t`Delete link`}
                                className="text-second"
                                onClick={() => handleRevoke(share.shareId)}
                            />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
});
