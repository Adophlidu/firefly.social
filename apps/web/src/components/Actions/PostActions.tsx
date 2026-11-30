'use client';

import { ENABLED_BOOKMARK_SOURCES } from '@dimensiondev/constants/computed';
import { PostType, Source } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { cn } from '@dimensiondev/utils/cn';
import { type HTMLProps, memo } from 'react';

import { Collect } from '#/components/Actions/Collect.js';
import { Comment } from '#/components/Actions/Comment.js';
import { Like } from '#/components/Actions/Like.js';
import { MiniApp } from '#/components/Actions/MiniApp.js';
import { Mirror } from '#/components/Actions/Mirror.js';
import { PostBookmark } from '#/components/Actions/PostBookmark.js';
import { PostStatistics } from '#/components/Actions/PostStatistics.js';
import { Share } from '#/components/Actions/Share.js';
import { Tips } from '#/components/Tips/index.js';
import { resolveFireflyProfileId } from '#/helpers/resolveFireflyProfileId.js';
import { useIsPostDetailPage } from '#/hooks/post/useIsPostDetailPage.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import { useFireflyIdentity } from '#/hooks/useFireflyIdentity.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/** Drop selected actions from the PostActions row (`PostPresentation.actionsMask`). */
export interface PostActionsMask {
    mirror?: boolean;
    collect?: boolean;
    bookmark?: boolean;
    comment?: boolean;
    /** Hide the PostStatistics row (comment/like counts + channel tag). */
    statistics?: boolean;
}

interface PostActionsProps extends HTMLProps<HTMLDivElement> {
    showChannelTag?: boolean;
    post: Post;
    disablePadding?: boolean;
    hideDate?: boolean;
    onSetScrollIndex?: () => void;
    actionsMask?: PostActionsMask;
    /** Show the Like count (default hides it). */
    showLikeCount?: boolean;
    /** Reply-compose overrides forwarded to the Comment action (e.g. a Take reply's position). */
    commentComposeOptions?: CommentComposeOptions;
    /** Indent 40px for a 32px header avatar (`PostPresentation.compact`). */
    compact?: boolean;
    /** Drop the Mini App entry where the body already renders frames as full cards. */
    hideMiniApp?: boolean;
}

export const PostActions = memo<PostActionsProps>(function PostActions({
    post,
    className,
    disabled = false,
    disablePadding = false,
    showChannelTag,
    hideDate,
    onSetScrollIndex,
    actionsMask,
    showLikeCount = false,
    commentComposeOptions,
    compact = false,
    hideMiniApp = false,
    ...rest
}) {
    const isMedium = useIsMedium('max');
    const isComment = post.type === PostType.Comment;
    const isDetailPage = useIsPostDetailPage();

    const identity = useFireflyIdentity(post.source, resolveFireflyProfileId(post.author) ?? '');

    const noLeftPadding = isDetailPage || isMedium || disablePadding;

    return (
        <footer
            className={cn(
                'mt-2 text-xs text-second',
                {
                    'pl-[52px]': !noLeftPadding && !compact,
                    'pl-10': !noLeftPadding && compact,
                },
                className,
            )}
            {...rest}
        >
            {/* Phones: the two groups dissolve so every action gets an equal share of the row, and each
                28px button gets an invisible 44px touch target (#11852 section 4). */}
            <ClickableArea
                className={cn(
                    'flex justify-between',
                    "max-md:[&_button]:relative max-md:[&_button]:after:absolute max-md:[&_button]:after:-inset-2 max-md:[&_button]:after:content-['']",
                )}
            >
                <div className="flex -translate-x-1.5 items-center space-x-2 max-md:contents">
                    {actionsMask?.comment ? null : (
                        <Comment
                            post={post}
                            hiddenCount
                            disabled={disabled}
                            commentComposeOptions={commentComposeOptions}
                        />
                    )}
                    {actionsMask?.mirror ? null : (
                        <Mirror
                            disabled={disabled}
                            shares={(post.stats?.mirrors || 0) + (post.stats?.quotes || 0)}
                            source={post.source}
                            postId={post.postId}
                            post={post}
                        />
                    )}
                    <Like isComment={isComment} post={post} disabled={disabled} hiddenCount={!showLikeCount} />
                </div>
                <div className="flex translate-x-1.5 items-center space-x-2 max-md:contents">
                    {post.source !== Source.Farcaster && post.canAct && !actionsMask?.collect ? (
                        <Collect
                            post={post}
                            count={post.stats?.countOpenActions}
                            disabled={disabled}
                            collected={post.hasActed}
                            hiddenCount
                        />
                    ) : null}
                    {ENABLED_BOOKMARK_SOURCES.includes(post.source) && !actionsMask?.bookmark ? (
                        <PostBookmark post={post} disabled={disabled} />
                    ) : null}
                    {identity.id ? (
                        <Tips post={post} identity={identity} disabled={disabled} handle={post.author.handle} />
                    ) : null}
                    {hideMiniApp ? null : <MiniApp post={post} disabled={disabled} />}
                    <Share key="share" disabled={disabled} post={post} />
                </div>
            </ClickableArea>
            {!actionsMask?.statistics ? (
                <PostStatistics
                    hideDate={hideDate}
                    hideSource={hideDate}
                    isComment={isComment}
                    post={post}
                    showChannelTag={showChannelTag}
                    onSetScrollIndex={onSetScrollIndex}
                />
            ) : null}
        </footer>
    );
});
