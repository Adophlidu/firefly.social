'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useCommentPost } from '#/hooks/useCommentPost.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { useDetailPostForActions } from '#/hooks/useDetailPostForActions.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface QuickReplyProps {
    source: SocialSource;
    post: Post;
}

export const QuickReply = memo<QuickReplyProps>(function QuickReply({ source, post: initialPost }) {
    const currentProfile = useCurrentProfile(source);
    const { data: post = initialPost } = useDetailPostForActions(initialPost);
    const { visuallyDisabled: commentDisabled, onComment } = useCommentPost(post, !currentProfile);

    if (!currentProfile) return null;

    return (
        <ClickableArea
            className={classNames(
                'flex items-center border-b border-line px-4 py-3',
                commentDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
            )}
            onClick={onComment}
        >
            <Avatar src={currentProfile.pfp} size={40} alt={currentProfile.profileId} />
            <div className="flex-1 p-3 text-[20px] text-secondary">
                <Trans>Post your reply</Trans>
            </div>
            <ActionButton disabled className="!flex-[0] text-nowrap px-6 py-[4px]">
                <SendIcon width={18} height={18} className="mr-1 text-primaryBottom" />
                <Trans>Send</Trans>
            </ActionButton>
        </ClickableArea>
    );
});
