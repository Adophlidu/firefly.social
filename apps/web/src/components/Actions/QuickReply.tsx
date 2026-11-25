'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { type CommentComposeOptions, useCommentPost } from '#/hooks/useCommentPost.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { useDetailPostForActions } from '#/hooks/useDetailPostForActions.js';
import { useFireflyAccountAvatar } from '#/hooks/useFireflyAccountAvatar.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface QuickReplyProps {
    source: SocialSource;
    post: Post;
    /** Reply-compose overrides; replies through the Firefly Lens account need only a Firefly login. */
    commentComposeOptions?: CommentComposeOptions;
}

export const QuickReply = memo<QuickReplyProps>(function QuickReply({
    source,
    post: initialPost,
    commentComposeOptions,
}) {
    const currentProfile = useCurrentProfile(source);
    const isLoginFirefly = useIsLoginFirefly();
    const fireflyAvatar = useFireflyAccountAvatar();
    const { data: post = initialPost } = useDetailPostForActions(initialPost);

    const viaFireflyAccount = !!commentComposeOptions?.useFireflyLensAccount;
    const canReply = viaFireflyAccount ? isLoginFirefly : !!currentProfile;
    const avatar = viaFireflyAccount ? fireflyAvatar : currentProfile?.pfp;

    const { visuallyDisabled: commentDisabled, onComment } = useCommentPost(post, !canReply, commentComposeOptions);

    if (!canReply) return null;

    return (
        <ClickableArea
            className={cn(
                'flex items-center border-b border-line px-4 py-3',
                commentDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
            )}
            onClick={onComment}
        >
            <Avatar src={avatar} size={40} alt={currentProfile?.profileId ?? 'avatar'} />
            <div className="flex-1 p-3 text-[20px] text-secondary">
                <Trans>Post your reply</Trans>
            </div>
            <ActionButton disabled className="h-8 !flex-[0] text-nowrap px-6">
                <SendIcon width={18} height={18} className="mr-1 text-primaryBottom" />
                <Trans>Send</Trans>
            </ActionButton>
        </ClickableArea>
    );
});
