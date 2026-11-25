'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { CommentIcon } from '@dimensiondev/icons/CommentIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { openCommentCompose } from '#/controllers/openOrbCommentCompose.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import type { OrbCommentMetadataPayload } from '#/helpers/ltp1.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';

interface TakeButtonProps {
    /** Builds the Take's LTP-1 tags + context; may fetch (e.g. the Polymarket event). Throws when it cannot. */
    buildPayload: () => Promise<OrbCommentMetadataPayload>;
}

/**
 * The comment entry of a trade activity cell: opens the "New Take" composer
 * with the trade's LTP-1 context attached. Signed-out users get the login modal,
 * like the cell's repost and like actions.
 */
export const TakeButton = memo<TakeButtonProps>(function TakeButton({ buildPayload }) {
    const isLogin = useIsLoginFirefly();

    const [{ loading }, handleClick] = useAsyncFn(async () => {
        if (!isLogin) {
            openLoginModalWithGuard();
            return;
        }

        try {
            openCommentCompose(await buildPayload());
        } catch (error) {
            enqueueErrorMessage(t`Something went wrong. Please try again.`, { error });
        }
    }, [isLogin, buildPayload]);

    return (
        <Tooltip placement="top" content={<Trans>Share your take</Trans>}>
            <ClickableButton
                loading={loading}
                onlyLoading
                loadingSize="sm"
                aria-label={t`Share your take`}
                className="inline-flex size-7 items-center justify-center rounded-full text-second hover:bg-link/[0.2] hover:text-link"
                onClick={handleClick}
            >
                <CommentIcon width={20} height={20} />
            </ClickableButton>
        </Tooltip>
    );
});
