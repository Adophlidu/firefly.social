import FireflyMonochromeIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import TruthSocialIcon from '@dimensiondev/assets/truth-social.svg';
import { VerifiedIcon } from '@dimensiondev/icons/VerifiedIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { Time } from '@dimensiondev/ui/Time';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

import { MoreAction } from '#/components/Actions/More.js';
import { AskChatButton } from '#/components/AskChatButton.js';
import { Link } from '#/components/Link.js';
import { NoSSR } from '#/components/NoSSR.js';
import { ProfileTippy } from '#/components/Profile/ProfileTippy.js';
import { ProfileVerifyBadge } from '#/components/ProfileVerifyBadge/index.js';
import { SignedIn } from '#/components/SignedIn.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { PostMoreAction } from '#/components/TrumpTruthSocial/PostMoreAction.js';
import { TweetUnavailableError } from '#/constants/error.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { isSendFromFirefly } from '#/helpers/isSendFromFirefly.js';
import { resolveFireflyIdentity } from '#/helpers/resolveFireflyProfileId.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { canAskChatAboutPost, postToChatClientTool } from '#/helpers/toChatClientTool.js';
import { useIsPostDetailPage } from '#/hooks/post/useIsPostDetailPage.js';
import { useDefiUnitedBadgeByProfile } from '#/hooks/useDefiUnitedBadge.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface PostHeaderProps {
    post: Post;
    isQuote?: boolean;
    isComment?: boolean;
    showDate?: boolean;
    onClickProfileLink?: () => void;
    /** Hide the @handle (used by the stripped-down Orb comment cell). */
    hideHeaderHandle?: boolean;
    /** Hide the more (…) menu. */
    hideMoreMenu?: boolean;
    /** Hide the non-Firefly source icon (the Firefly icon stays). */
    hideNonFireflySourceIcon?: boolean;
    /** Show the "Ask Firefly AI" entry left of the more menu (the post detail page only). */
    showAskChat?: boolean;
}

export const PostHeader = memo<PostHeaderProps>(function PostHeader({
    post,
    isQuote = false,
    isComment = false,
    showDate = false,
    onClickProfileLink,
    hideHeaderHandle = false,
    hideMoreMenu = false,
    hideNonFireflySourceIcon = false,
    showAskChat = false,
}) {
    const author = post.author;
    const profileLink = getProfileUrl(author);

    const isDetailPage = useIsPostDetailPage();
    const { data: defiUnitedTier } = useDefiUnitedBadgeByProfile(author);
    const avatarSize = isQuote ? 24 : 40;

    const identity = resolveFireflyIdentity(author);
    const shouldAlwaysBreakHandleLine = !isQuote && isDetailPage && !isComment && !showDate;

    if (!identity) return null;

    const renderHandle = (className?: string) => (
        <ProfileTippy identity={identity} disabled={post.isTruthSocial}>
            <Link
                href={profileLink}
                className={classNames('shrink-0 truncate text-medium leading-5 text-secondary', className)}
                onClick={stopPropagation}
            >
                @{author.handle}
            </Link>
        </ProfileTippy>
    );

    return (
        <header className={classNames('flex gap-3', isQuote ? 'items-center' : 'items-start')}>
            <ProfileTippy identity={identity} disabled={post.isTruthSocial}>
                <Link
                    href={profileLink}
                    className="z-1"
                    onClick={(event) => {
                        event.stopPropagation();
                        onClickProfileLink?.();
                    }}
                >
                    <Avatar
                        className={classNames({
                            'size-10': !isQuote,
                            'size-6': isQuote,
                        })}
                        src={author.pfp || getStampAvatarByProfileId(author.source, author.profileId)}
                        size={avatarSize}
                        alt={author.profileId}
                    />
                </Link>
            </ProfileTippy>

            <address
                className={classNames('min-w-0 not-italic', {
                    'w-[calc(100%-40px-20px-24px)]': !isQuote,
                    'w-[calc(100%-24px-24px)]': isQuote,
                })}
            >
                <div className="flex max-w-full flex-1 items-center overflow-hidden">
                    <ProfileTippy identity={identity} disabled={post.isTruthSocial}>
                        <Link
                            href={profileLink}
                            className="mr-1 truncate text-medium font-bold leading-5 text-main hover:underline"
                            onClick={stopPropagation}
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
                    {defiUnitedTier ? (
                        <DefiUnitedBadge
                            tier={defiUnitedTier.tier}
                            symbol={defiUnitedTier.symbol}
                            amount={defiUnitedTier.amount}
                            className="shrink-0 sm:mr-2"
                        />
                    ) : null}
                    {!isQuote && !hideHeaderHandle
                        ? renderHandle(shouldAlwaysBreakHandleLine ? 'hidden' : 'hidden min-[620px]:block')
                        : null}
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
                    {post.isAd ? <span className="ml-1 shrink-0 text-medium leading-5 text-secondary">Ad</span> : null}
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
