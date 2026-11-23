import { useLingui } from '@lingui/react/macro';
import { useCallback, useState } from 'react';

import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { createShare } from '#/lib/api.js';
import { isEmbedded } from '#/lib/iframeBridge.js';
import { buildManageSharesUrl, buildPublicShareUrl } from '#/lib/shareUrl.js';

interface UseShareLinkOptions {
    sessionId: string | null;
    /** The whole thread is shareable only once a turn has finished. */
    canShare: boolean;
}

/** Creates a public share link for the thread or one reply and copies it. */
export function useShareLink({ sessionId, canShare }: UseShareLinkOptions) {
    const { t } = useLingui();
    const enqueueSnackbar = useEnqueueSnackbar();
    // `'all'` = header share; a turn id = that assistant message's share.
    const [shareBusy, setShareBusy] = useState<'all' | string | null>(null);

    const copyShareLink = useCallback(
        async (session: string, turnIds?: readonly string[]) => {
            const { share } = await createShare(session, turnIds);
            const shareUrl = buildPublicShareUrl(share.shareId);
            try {
                await navigator.clipboard.writeText(shareUrl);
            } catch {
                enqueueSnackbar(t`Could not copy the link.`, { variant: 'error' });
                return;
            }

            enqueueSnackbar(t`Link copied to clipboard.`, {
                variant: 'success',
                href: buildManageSharesUrl(session, isEmbedded() ? window.location.origin : undefined),
                actionLabel: t`Manage chats`,
            });
        },
        [enqueueSnackbar, t],
    );

    const share = useCallback(
        (busy: 'all' | string, turnIds?: readonly string[]) => {
            if (!sessionId || shareBusy !== null) return;
            setShareBusy(busy);
            void copyShareLink(sessionId, turnIds)
                .catch(() => {
                    enqueueSnackbar(t`Could not create the share link.`, { variant: 'error' });
                })
                .finally(() => {
                    setShareBusy(null);
                });
        },
        [copyShareLink, enqueueSnackbar, sessionId, shareBusy, t],
    );

    const shareTurn = useCallback((turnId: string) => share(turnId, [turnId]), [share]);

    const shareSession = () => {
        if (!canShare) return;
        share('all');
    };

    return {
        shareBusy,
        shareSession,
        shareTurn,
    };
}
