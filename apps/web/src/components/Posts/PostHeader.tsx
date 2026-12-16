import FireflyMonochromeIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import TruthSocialIcon from '@dimensiondev/assets/truth-social.svg';
import { VerifiedIcon } from '@dimensiondev/icons/VerifiedIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { Time } from '@dimensiondev/ui/Time';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

import { MoreAction } from '#/components/Actions/More.js';
import { AskChatButton } from '#/components/AskChatButton.js';
import { Link } from '#/components/Link.js';
import { NoSSR } from '#/components/NoSSR.js';
import { ProfileTippy } from '#/components/Profile/ProfileTippy.js';
import { ProfileBadges } from '#/components/ProfileBadges/index.js';
import { ProfileBadgePlacement, ProfileBadgeSurface } from '#/components/ProfileBadges/types.js';
import { ProfileVerifyBadge } from '#/components/ProfileVerifyBadge/index.js';
import { SignedIn } from '#/components/SignedIn.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { PostMoreAction } from '#/components/TrumpTruthSocial/PostMoreAction.js';
import { TweetUnavailableError } from '#/constants/error.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { isSendFromFirefly } from '#/helpers/isSendFromFirefly.js';
import { resolveFireflyIdentity } from '#/helpers/resolveFireflyProfileId.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { canAskChatAboutPost, postToChatClientTool } from '#/helpers/toChatClientTool.js';
import { useIsPostDetailPage } from '#/hooks/post/useIsPostDetailPage.js';
import { useFireflyAccountOfLensProfile } from '#/hooks/useFireflyAccountOfLensProfile.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface PostHeaderProps {
    post: Post;
    isQuote?: boolean;
    isComment?: boolean;
    showDate?: boolean;
    /** Hide the @handle (`PostPresentation.hideHeaderHandle`). */
    hideHeaderHandle?: boolean;
    /** Hide the more (…) menu. */
    hideMoreMenu?: boolean;
    /** Hide the non-Firefly source icon (the Firefly icon stays). */
    hideNonFireflySourceIcon?: boolean;
    /** Show the "Ask Firefly AI" entry left of the more menu (the post detail page only). */
    showAskChat?: boolean;
    /** Rendered after the name, before the time (`PostPresentation.headerBadge`). */
    badge?: ReactNode;
    /** A 32px avatar with an 8px gap (`PostPresentation.compact`). */
    compact?: boolean;
}

export const PostHeader = memo<PostHeaderProps>(function PostHeader({
    post,
    isQuote = false,
    isComment = false,
    showDate = false,
    hideHeaderHandle = false,
    hideMoreMenu = false,
    hideNonFireflySourceIcon = false,
    showAskChat = false,
    badge,
    compact = false,
}) {
    const author = post.author;
    // A Firefly-created Lens account links to the Firefly profile it stands for.
    const fireflyUid = useFireflyAccountOfLensProfile(author).uid;
    const profileLink = fireflyUid ? getFireflyProfileUrl(fireflyUid) : getProfileUrl(author);

    const isDetailPage = useIsPostDetailPage();
    const avatarSize = isQuote ? 24 : compact ? 32 : 40;

    const identity = resolveFireflyIdentity(author);
    const shouldAlwaysBreakHandleLine = !isQuote && isDetailPage && !isComment && !showDate;

    if (!identity) return null;

    const renderHandle = (className?: string) => (
        <ProfileTippy identity={identity} disabled={post.isTruthSocial}>
            <Link
                href={profileLink}
                className={cn('shrink-0 truncate text-medium leading-5 text-secondary', className)}
                onClick={stopPropagation}
                prefetch={false}
            >
                @{getProfileDisplayHandle(author)}
            </Link>
        </ProfileTippy>
    );

    return (
        <header
            data-post-header={isQuote ? undefined : ''}
            className={cn('flex', compact ? 'gap-2' : 'gap-3', isQuote ? 'items-center' : 'items-start')}
        >
            <ProfileTippy identity={identity} disabled={post.isTruthSocial}>
                <Link href={profileLink} className="relative z-1 flex" onClick={stopPropagation} prefetch={false}>
                    <Avatar
                        data-post-avatar=""
                        className={cn({
                            'size-10': !isQuote && !compact,
                            'size-8': !isQuote && compact,
                            'size-6': isQuote,
                        })}
                        src={author.pfp || getStampAvatarByProfileId(author.source, author.profileId)}
                        size={avatarSize}
                        alt={author.profileId}
                    />
                    <ProfileBadges
                        surface={ProfileBadgeSurface.Post}
                        placement={ProfileBadgePlacement.Avatar}
                        target={{ type: 'profile', profile: author }}
                    />
                </Link>
            </ProfileTippy>

            <address
                data-post-author=""
                className={cn('min-w-0 not-italic', {
                    'w-[calc(100%-40px-20px-24px)]': !isQuote && !compact,
                    'w-[calc(100%-32px-8px-24px)]': !isQuote && compact,
                    'w-[calc(100%-24px-24px)]': isQuote,
                })}
            >
                {/* With a badge, the name keeps priority: below 620px the badge and time wrap under it
                    when they do not fit, from 620px they share the row and the badge truncates. */}
                <div
                    data-post-author-row={badge ? 'badge' : ''}
                    className={cn('flex max-w-full flex-1 items-center overflow-hidden', {
                        'max-[619px]:flex-wrap': !!badge,
                    })}
                >
                    <ProfileTippy identity={identity} disabled={post.isTruthSocial}>
                        <Link
                            data-post-author-name=""
                            href={profileLink}
                            className={cn('mr-1 truncate text-medium font-bold leading-5 text-main hover:underline', {
                                'max-w-full shrink-0 min-[620px]:max-w-[60%]': !!badge,
                            })}
                            onClick={stopPropagation}
                            prefetch={false}
                        >
                            {author.displayName}
                        </Link>
                    </ProfileTippy>
                    {post.isTruthSocial ? (
                        <div className="flex shrink-0 items-center space-x-1 sm:mr-2">
                            <VerifiedIcon variant="filled" style={{ color: '#FF4775' }} className="size-4 shrink-0" />
                        </div>
                    ) : (
                        <ProfileVerifyBadge className="flex shrink-0 items-center space-x-1 sm:mr-2" profile={author} />
                    )}
                    <ProfileBadges
                        surface={ProfileBadgeSurface.Post}
                        target={{ type: 'profile', profile: author }}
                        className="shrink-0 sm:mr-2"
                    />
                    {isQuote && !hideHeaderHandle ? renderHandle('min-w-0 shrink') : null}
                    {!isQuote && !hideHeaderHandle
                        ? renderHandle(shouldAlwaysBreakHandleLine ? 'hidden' : 'hidden min-[620px]:block')
                        : null}
                    <div className={badge ? 'flex min-w-0 max-w-full items-center' : 'contents'}>
                        {badge ? <div className="flex min-w-0 overflow-hidden">{badge}</div> : null}
                        {post.timestamp && (isComment || isQuote || !isDetailPage || showDate) ? (
                            <>
                                <span className="mx-1 leading-5 text-secondary">·</span>
                                <Time
                                    dateTime={post.timestamp}
                                    className="whitespace-nowrap text-medium leading-5 text-secondary"
                                >
                                    <TimestampFormatter time={post.timestamp} />
                                </Time>
                                <span className="mx-1 leading-5 text-secondary">·</span>
                            </>
                        ) : null}
                        {isSendFromFirefly(post) ? (
                            <FireflyMonochromeIcon
                                fontSize={15}
                                width={15}
                                height={15}
                                className="mr-1 inline shrink-0 text-second"
                            />
                        ) : null}
                        {hideNonFireflySourceIcon ? null : post.isTruthSocial ? (
                            <TruthSocialIcon width={15} height={15} className="shrink-0 text-second" />
                        ) : (
                            <SocialSourceIcon mono className="shrink-0 text-second" source={post.source} size={15} />
                        )}
                        {post.isAd ? (
                            <span className="ml-1 shrink-0 text-medium leading-5 text-secondary">Ad</span>
                        ) : null}
                    </div>
                </div>
                {!isQuote && !hideHeaderHandle ? (
                    <div className={shouldAlwaysBreakHandleLine ? '' : 'min-[620px]:hidden'}>{renderHandle()}</div>
                ) : null}
            </address>
            <div className="ml-auto flex items-center space-x-2 self-baseline">
                <NoSSR mode="mounted">
                    {showAskChat &&
                    !isQuote &&
                    canAskChatAboutPost(post) &&
                    post.metadata.content?.content !== TweetUnavailableError.message ? (
                        <AskChatButton
                            kind="post"
                            // `showAskChat` marks the detail page's main post only.
                            pageContext
                            getTool={() => postToChatClientTool(post)}
                            buttonClassName="size-auto text-secondary"
                        />
                    ) : null}
                    {!post.isHidden && !isQuote && !hideMoreMenu ? (
                        <SignedIn>
                            {post.isTruthSocial ? (
                                <PostMoreAction post={post} />
                            ) : (
                                <MoreAction channel={post.channel} source={post.source} author={author} post={post} />
                            )}
                        </SignedIn>
                    ) : null}
                </NoSSR>
            </div>
        </header>
    );
});
