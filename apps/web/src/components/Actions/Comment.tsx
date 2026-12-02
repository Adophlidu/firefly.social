'use client';

import { CommentIcon } from '@dimensiondev/icons/CommentIcon';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { humanize, nFormatter } from '@dimensiondev/utils/nFormatter';
import { Trans, useLingui } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo } from 'react';

import { CommentOnXMenu } from '#/components/CommentOnXMenu.js';
import { type CommentComposeOptions, useCommentPost } from '#/hooks/useCommentPost.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { usePreferencesState } from '#/store/usePreferenceStore.js';

interface CommentProps {
    post: Post;
    disabled?: boolean;
    hiddenCount?: boolean;
    /** Reply-compose overrides (e.g. the replier's position on a Take reply). */
    commentComposeOptions?: CommentComposeOptions;
}

export const Comment = memo<CommentProps>(function Comment({
    post,
    disabled = false,
    hiddenCount = false,
    commentComposeOptions,
}) {
    const { t } = useLingui();
    const count = post.stats?.comments ?? 0;

    const {
        buttonDisabled,
        message: disabledMessage,
        visuallyDisabled: commentDisabled,
        onComment,
    } = useCommentPost(post, disabled, commentComposeOptions);
    const { message, type } = disabledMessage || {};

    // A `toast` message means the reply is blocked by X's API but the click is
    // still actionable: offer to continue on X via a dropdown menu. Once the
    // user opts into "always", skip the menu and let the button open X directly.
    const { preferences } = usePreferencesState();
    const showCommentOnXMenu = type === 'toast' && !preferences.ALWAYS_COMMENT_ON_X;

    if (showCommentOnXMenu) {
        return (
            <ClickableArea className={cn('flex w-min items-center space-x-1 md:space-x-2')}>
                <CommentOnXMenu post={post} count={count} />
                {!hiddenCount && count ? (
                    <span className="text-xs font-medium text-main">{nFormatter(count)}</span>
                ) : null}
            </ClickableArea>
        );
    }

    return (
        <ClickableArea className={cn('flex w-min items-center space-x-1 md:space-x-2')}>
            <Tooltip
                placement="top"
                disabled={disabled}
                content={
                    message && type === 'tooltip' ? (
                        message
                    ) : count && count > 0 ? (
                        <Trans>{humanize(count)} Comments</Trans>
                    ) : (
                        <Trans>Comment</Trans>
                    )
                }
            >
                <motion.button
                    whileTap={commentDisabled ? {} : { scale: 0.9 }}
                    className={cn(
                        'inline-flex size-7 items-center justify-center rounded-full text-second hover:bg-link/[0.2] hover:text-link focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                        commentDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                    )}
                    aria-label={t`Comment`}
                    onClick={() => {
                        // `toast` (continue on X), `restricted` (Lens rule gate), and
                        // `tooltip` (legacy reply rules) still route through onComment
                        // so the user gets the same warning as the detail quick-reply panel.
                        if (buttonDisabled && type !== 'toast' && type !== 'restricted' && type !== 'tooltip') return;
                        onComment();
                    }}
                >
                    <CommentIcon width={20} height={20} />
                </motion.button>
            </Tooltip>
            {!hiddenCount && count ? <span className="text-xs font-medium text-main">{nFormatter(count)}</span> : null}
        </ClickableArea>
    );
});
