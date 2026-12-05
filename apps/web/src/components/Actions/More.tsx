'use client';

import { ENABLED_BOOKMARK_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { PageRoute, Source } from '@dimensiondev/enums';
import { useEverSeen } from '@dimensiondev/hooks/useEverSeen';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { UserAddIcon } from '@dimensiondev/icons/UserAddIcon';
import { UserRemoveIcon } from '@dimensiondev/icons/UserRemoveIcon';
import { isSameDmAccount } from '@dimensiondev/orb-chat';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { menuActionRowClassName, MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback } from 'react';

import { MuteChannelButton } from '#/components/Actions/MuteChannelButton.js';
import { MuteProfileButton } from '#/components/Actions/MuteProfileButton.js';
import { PostBookmark } from '#/components/Actions/PostBookmark.js';
import { ReportPostButton } from '#/components/Actions/ReportPostButton.js';
import { Link } from '#/components/Link.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { ToggleFollowButton } from '#/components/Profile/ToggleFollowButton.js';
import { queryClient } from '#/configs/queryClient.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { openDirectMessagePanel } from '#/controllers/openDirectMessagePanel.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { supportsMuteProfile } from '#/helpers/profileCapabilities.js';
import { resolvePostEngagementUrl } from '#/helpers/resolveEngagementUrl.js';
import { resolveFireflyProfileId } from '#/helpers/resolveFireflyProfileId.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { useDeletePost } from '#/hooks/useDeletePost.js';
import { useAuthenticatedDmAccount } from '#/hooks/useDmSession.js';
import { useIsMyRelatedProfile } from '#/hooks/useIsMyRelatedProfile.js';
import { useRefreshedProfile } from '#/hooks/useRefreshedProfile.js';
import { useReportPost } from '#/hooks/useReportPost.js';
import { useToggleMutedChannel } from '#/hooks/useToggleMutedChannel.js';
import { useToggleMutedProfile } from '#/hooks/useToggleMutedProfile.js';
import type { Channel, Post, Profile } from '#/providers/types/SocialMedia.js';

interface MoreProps {
    source: SocialSource;
    author: Profile;
    channel?: Channel;
    post?: Post;
}

export const MoreAction = memo<MoreProps>(function MoreAction({ source, author: propAuthor, post, channel }) {
    const [seen, ref] = useEverSeen<HTMLButtonElement>();
    const currentProfile = useCurrentProfile(source);
    const { authenticatedAccount } = useAuthenticatedDmAccount();
    const isMedium = useIsMedium();

    const isMyPost = isSameProfile(propAuthor, currentProfile);
    const isMyProfile = useIsMyRelatedProfile(source, resolveFireflyProfileId(propAuthor) ?? '');
    // profile from external data source (e.g. tweets) doesn't have viewerContext status
    const needToRefreshAuthor =
        !isMyProfile && seen && source === Source.Twitter && propAuthor?.viewerContext?.following === undefined;
    const { data: refreshedAuthor } = useRefreshedProfile(propAuthor, needToRefreshAuthor);
    const author = refreshedAuthor ?? propAuthor;
    const isCurrentDmAccount = isSameDmAccount(authenticatedAccount, author.address);

    const isFollowing = !!author?.viewerContext?.following;
    const isPending = !!author?.viewerContext?.followPending;

    const [{ loading: deleting }, deletePost] = useDeletePost(source);
    const [, reportPost] = useReportPost();
    const [, toggleMutedProfile] = useToggleMutedProfile(source);
    const [, toggleMutedChannel] = useToggleMutedChannel();

    const followButtonLabelRender = useCallback(
        (showSuperFollow: boolean, loading: boolean) => {
            const icon = loading ? (
                <LoadingIcon size="md" />
            ) : isPending ? (
                <ClockIcon width={18} height={18} />
            ) : isFollowing ? (
                <UserRemoveIcon width={18} height={18} />
            ) : (
                <UserAddIcon width={18} height={18} />
            );
            return (
                <>
                    {icon}
                    <span className="font-bold leading-[22px] text-main">
                        {showSuperFollow ? (
                            <Trans>Super Follow</Trans>
                        ) : isPending ? (
                            <Trans>Follow Pending</Trans>
                        ) : isFollowing ? (
                            <Trans>Unfollow @{getProfileDisplayHandle(author)}</Trans>
                        ) : (
                            <Trans>Follow @{getProfileDisplayHandle(author)}</Trans>
                        )}
                    </span>
                </>
            );
        },
        [isPending, isFollowing, author],
    );

    // all menu items are hidden
    if (!isMyPost && isMyProfile && !(channel && currentProfile) && !post) return null;

    return (
        <MoreActionMenu
            className="z-10"
            source={source}
            tooltip={<Trans>More</Trans>}
            button={<MoreIcon width={20} height={20} className="text-secondary" />}
        >
            <MenuGroup>
                {isMyPost ? (
                    <MenuItem>
                        {({ close }) => (
                            <MenuButton
                                onClick={() => {
                                    close();
                                    if (post?.postId) deletePost(post);
                                }}
                            >
                                {deleting ? (
                                    <LoadingIcon size="md" className="text-danger" />
                                ) : (
                                    <DeleteIcon width={18} height={18} className="text-danger" />
                                )}
                                <span className="font-bold leading-[22px] text-danger">
                                    <Trans>Delete post</Trans>
                                </span>
                            </MenuButton>
                        )}
                    </MenuItem>
                ) : (
                    <>
                        {FEATURE_FLAGS.messages &&
                        source === Source.Lens &&
                        !isMyPost &&
                        !isCurrentDmAccount &&
                        author.address ? (
                            <MenuItem>
                                {({ close }) =>
                                    isMedium ? (
                                        <MenuButton
                                            onClick={(event) => {
                                                stopPropagation(event);
                                                close();
                                                openDirectMessagePanel({
                                                    targetUserId: author.address as string,
                                                    name: author.displayName || author.handle,
                                                    handle: author.handle,
                                                    avatarUrl: author.pfp ?? undefined,
                                                });
                                            }}
                                        >
                                            <MailIcon width={18} height={18} />
                                            <span className="font-bold leading-[22px] text-main">
                                                {author.handle ? (
                                                    <Trans>Message @{getProfileDisplayHandle(author)}</Trans>
                                                ) : (
                                                    <Trans>Message</Trans>
                                                )}
                                            </span>
                                        </MenuButton>
                                    ) : (
                                        <Link
                                            href={`${PageRoute.Messages}?to=${encodeURIComponent(author.address as string)}`}
                                            className={cn(
                                                menuActionRowClassName,
                                                'box-border cursor-pointer hover:bg-bg',
                                            )}
                                            onClick={(event) => {
                                                stopPropagation(event);
                                                close();
                                            }}
                                        >
                                            <MailIcon width={18} height={18} />
                                            <span className="font-bold leading-[22px] text-main">
                                                {author.handle ? (
                                                    <Trans>Message @{getProfileDisplayHandle(author)}</Trans>
                                                ) : (
                                                    <Trans>Message</Trans>
                                                )}
                                            </span>
                                        </Link>
                                    )
                                }
                            </MenuItem>
                        ) : null}
                        {!isMyProfile && supportsMuteProfile(source) ? (
                            <>
                                <MenuItem>
                                    {({ close }) => (
                                        <ToggleFollowButton
                                            className={cn(menuActionRowClassName, 'cursor-pointer hover:bg-bg')}
                                            onClick={close}
                                            profile={author}
                                            ref={ref}
                                        >
                                            {followButtonLabelRender}
                                        </ToggleFollowButton>
                                    )}
                                </MenuItem>
                                {post && [Source.Lens, Source.Farcaster].includes(source) ? (
                                    <MenuItem>
                                        {({ close }) => (
                                            <ReportPostButton post={post} onReport={reportPost} onClick={close} />
                                        )}
                                    </MenuItem>
                                ) : null}
                            </>
                        ) : null}
                        {channel && source === Source.Farcaster ? (
                            <MenuItem>
                                {({ close }) => (
                                    <MuteChannelButton
                                        channel={channel}
                                        onToggle={async (channel: Channel) => {
                                            const result = await toggleMutedChannel(channel);
                                            queryClient.refetchQueries({
                                                queryKey: ['posts', channel.source],
                                            });
                                            return result;
                                        }}
                                        onClick={close}
                                    />
                                )}
                            </MenuItem>
                        ) : null}
                        {!isMyProfile ? (
                            <MenuItem>
                                {({ close }) => (
                                    <MuteProfileButton profile={author} onToggle={toggleMutedProfile} onClick={close} />
                                )}
                            </MenuItem>
                        ) : null}
                    </>
                )}
                {post && ENABLED_BOOKMARK_SOURCES.includes(post.source) ? (
                    <MenuItem>{({ close }) => <PostBookmark onlyIcon={false} post={post} onClick={close} />}</MenuItem>
                ) : null}
                {post?.postId ? (
                    <MenuItem>
                        <Link
                            shallow
                            href={resolvePostEngagementUrl(post)}
                            className={cn(menuActionRowClassName, 'box-border cursor-pointer hover:bg-bg')}
                            onClick={stopPropagation}
                        >
                            <ChartBarIcon width={18} height={18} />
                            <span className="font-bold leading-[22px] text-main">
                                <Trans>View engagements</Trans>
                            </span>
                        </Link>
                    </MenuItem>
                ) : null}
            </MenuGroup>
        </MoreActionMenu>
    );
});
