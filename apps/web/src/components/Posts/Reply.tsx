'use client';

import AnonymousAvatar from '@dimensiondev/assets/anonymous-avatar.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { ENABLED_REPLY_SOURCES } from '@dimensiondev/constants/computed';
import { useIsLarge } from '@dimensiondev/hooks/useMediaQuery';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';
import { memo, useCallback, useMemo, useState } from 'react';

import { Editor } from '#/components/Compose/Editor.js';
import { ExcludeReplyUserListModal } from '#/components/Posts/ExcludeReplyUserList.js';
import { PostBody } from '#/components/Posts/PostBody.js';
import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useCurrentAvailableProfile } from '#/hooks/useCurrentProfile.js';
import type { Post, Profile } from '#/providers/types/SocialMedia.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';
import type { CompositePost } from '#/types/compose.js';

interface ReplyProps {
    post: Post;
    compositePost: CompositePost;
}

export const Reply = memo<ReplyProps>(function Reply({ post, compositePost }) {
    const isLarge = useIsLarge();
    const ownProfile = useCurrentAvailableProfile(post.source);
    const fireflyLensProfile = useFireflyLensProfileStore.use.currentProfile();
    // A Take reply publishes as the Firefly Lens account, not the user's own profile.
    const currentProfile = compositePost.useFireflyLensAccount ? fireflyLensProfile : ownProfile;

    const [open, setOpen] = useState(false);
    const { excludeReplyProfileIds = EMPTY_LIST } = useCompositePost();
    const updateExcludeReplyProfileIds = useComposeStateStore.use.updateExcludeReplyProfileIds();

    const { data, isLoading } = useQuery({
        queryKey: ['post-thread', post.source, post.postId],
        queryFn() {
            const provider = resolveSocialMediaProvider(post.source);
            return provider.getThreadByPostId(post.postId);
        },
    });

    const profiles = useMemo(() => uniqBy(data?.map((x) => x.author) ?? [], (x) => x.profileId), [data]);
    const replyingProfilesContent = useMemo(() => {
        const filteredProfiles = profiles.filter((profile) => !excludeReplyProfileIds.includes(profile.profileId));
        if (filteredProfiles.length === 2) {
            return (
                <Trans>
                    Replying to <span className="text-link">@{filteredProfiles[0].handle}</span> and{' '}
                    <span className="text-link">@{filteredProfiles[1].handle}</span> on {resolveSourceName(post.source)}
                </Trans>
            );
        }
        if (filteredProfiles.length === 3) {
            return (
                <Trans>
                    Replying to <span className="text-link">@{filteredProfiles[0].handle}</span>
                    {' ,'}
                    <span className="text-link">@{filteredProfiles[1].handle}</span> and{' '}
                    <span className="text-link">@{filteredProfiles[2].handle}</span> on {resolveSourceName(post.source)}
                </Trans>
            );
        }
        if (filteredProfiles.length >= 4) {
            return (
                <Trans>
                    Replying to <span className="text-link">@{filteredProfiles[0].handle}</span>
                    {' ,'}
                    <span className="text-link">@{filteredProfiles[1].handle}</span> and{' '}
                    <span className="text-link">{filteredProfiles.length - 2} others</span> on{' '}
                    {resolveSourceName(post.source)}
                </Trans>
            );
        }
        return (
            <Trans>
                Replying to <span className="text-link">@{getProfileDisplayHandle(post.author)}</span> on{' '}
                {resolveSourceName(post.source)}
            </Trans>
        );
    }, [excludeReplyProfileIds, post.author, post.source, profiles]);

    const handleCloseExcludeReplyModal = useCallback(() => setOpen(false), []);
    const handleOpenExcludeReplyModal = useCallback(() => setOpen(true), []);
    const handleClickExcludeReplyProfile = useCallback(
        (x: Profile, checked: boolean) => {
            updateExcludeReplyProfileIds(
                !checked
                    ? [...excludeReplyProfileIds, x.profileId]
                    : excludeReplyProfileIds.filter((id) => id !== x.profileId),
            );
        },
        [excludeReplyProfileIds, updateExcludeReplyProfileIds],
    );
    const excludeReplyModalChildren = useMemo(
        () => (
            <div
                className="mt-3 min-h-[20px] cursor-pointer text-medium text-placeholder"
                onClick={handleOpenExcludeReplyModal}
            >
                {replyingProfilesContent}
            </div>
        ),
        [handleOpenExcludeReplyModal, replyingProfilesContent],
    );

    return (
        <>
            <div className="flex gap-3">
                <div className="flex flex-col items-center">
                    <ProfileAvatar profile={post.author} enableSourceIcon={false} />
                    <div className="min-h-[40px] flex-1 border-[0.8px] border-gray-300 bg-gray-300 dark:border-gray-700 dark:bg-gray-700" />
                </div>
                <div className="flex-1 overflow-hidden">
                    <div className="w-full text-left">
                        <PostBody post={post} isReply disablePadding={post.isHidden || post.isEncrypted} />
                        {isLoading ? (
                            <p className="mt-3 flex min-h-[20px] items-center text-medium text-placeholder">
                                <Trans>
                                    <LoadingIcon className="mr-1" size="sm" /> Loading
                                </Trans>
                            </p>
                        ) : ENABLED_REPLY_SOURCES.includes(post.source) ? (
                            <div className="mt-3 min-h-[20px] cursor-pointer text-medium text-placeholder">
                                {replyingProfilesContent}
                            </div>
                        ) : (
                            <ExcludeReplyUserListModal
                                post={post}
                                profiles={profiles}
                                onClose={handleCloseExcludeReplyModal}
                                open={open}
                                excluded={excludeReplyProfileIds}
                                onClickProfile={handleClickExcludeReplyProfile}
                            >
                                {excludeReplyModalChildren}
                            </ExcludeReplyUserListModal>
                        )}
                    </div>
                </div>
            </div>
            <div className="relative flex flex-1 gap-3">
                {compositePost.isAnonymous ? (
                    <AnonymousAvatar width={isLarge ? 40 : 36} height={isLarge ? 40 : 36} />
                ) : currentProfile ? (
                    <ProfileAvatar profile={currentProfile} enableSourceIcon={false} />
                ) : null}
                <div className="flex flex-1 pt-2">
                    <Editor post={compositePost} replying />
                </div>
            </div>
        </>
    );
});
