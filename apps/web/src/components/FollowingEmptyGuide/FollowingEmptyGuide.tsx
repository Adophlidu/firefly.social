'use client';

import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Plural, Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { BioMarkup } from '#/components/Markup/BioMarkup.js';
import { FollowButton } from '#/components/Profile/FollowButton.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { Link } from '#/esm/Link.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { partitionSuggestedFollows } from '#/helpers/partitionSuggestedFollows.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useFollowAllSuggested } from '#/hooks/useFollowAllSuggested.js';
import { useSuggestedFollowProfiles } from '#/hooks/useSuggestedFollowProfiles.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

function SuggestedProfileRow({ profile }: { profile: Profile }) {
    const followerCount = profile.followerCount || 0;
    const profileUrl = getProfileUrl(profile);
    return (
        <div className="flex items-start gap-3 border-b border-secondaryLine px-4 py-3 last:border-b-0 dark:border-line">
            <Link href={profileUrl} prefetch={false} className="shrink-0">
                <Avatar className="rounded-full border" src={profile.pfp} size={44} alt={profile.displayName} />
            </Link>
            <div className="min-w-0 grow">
                <p className="flex items-center gap-2">
                    <Link className="truncate font-bold text-main" href={profileUrl} prefetch={false}>
                        {profile.displayName || profile.handle}
                    </Link>
                    <SocialSourceIcon mono className="shrink-0 text-secondary" size={16} source={profile.source} />
                </p>
                <p className="flex items-center whitespace-nowrap text-medium text-secondary">
                    <Link className="truncate" href={profileUrl} prefetch={false}>
                        @{getProfileDisplayHandle(profile)}
                    </Link>
                    <span className="mx-1">·</span>
                    <span className="whitespace-nowrap">
                        <span className="font-bold text-lightMain">{nFormatter(followerCount)} </span>
                        <Plural value={followerCount} one="Follower" other="Followers" />
                    </span>
                </p>
                {profile.bio ? (
                    // One truncating line, bio links clickable above the row's own links.
                    <BioMarkup
                        className="truncate text-medium text-second [&>p]:inline [&_br]:hidden"
                        source={profile.source}
                        profile={profile}
                    >
                        {profile.bio}
                    </BioMarkup>
                ) : null}
            </div>
            <FollowButton
                profile={profile}
                watching
                hasMutedButton={false}
                autoQueryMuted={false}
                className="flex-none"
            />
        </div>
    );
}

/**
 * Replaces the empty Following feed of an account with no active source (X-only, email-only, or
 * every source toggled off in Following settings). Suggestions match the logged-in sources, so
 * Follow all is always actionable; email-only falls back to the default sources and the rows
 * become a bind guide — a Follow clicked while unbound opens that source's login view and
 * completes after the bind (pending follow).
 */
export const FollowingEmptyGuide = memo(function FollowingEmptyGuide({ className }: { className?: string }) {
    const profilesAll = useCurrentProfilesAll();

    // Every social source counts here: X is whitelist-gated out of the Following feed, but
    // following X profiles works, so a logged-in X account still gets its RootData suggestions.
    const boundSources = useMemo(() => {
        const bound = new Set<SocialSource>();
        for (const source of SORTED_SOCIAL_SOURCES) {
            if (profilesAll[source]?.profileId) bound.add(source);
        }

        return bound;
    }, [profilesAll]);

    // Email-only (no social persona): keep the default sources, so the rows stay a bind guide.
    const suggestionSources = useMemo(
        () => (boundSources.size ? SORTED_SOCIAL_SOURCES.filter((source) => boundSources.has(source)) : undefined),
        [boundSources],
    );
    const { data: suggested, isLoading } = useSuggestedFollowProfiles(suggestionSources);
    const followAll = useFollowAllSuggested();

    // viewerContext is absent while signed out of a source, so rows without it stay followable.
    const partition = useMemo(
        () => partitionSuggestedFollows(suggested ?? [], boundSources),
        [suggested, boundSources],
    );
    // With no bound source nothing is followed yet, so the button must not claim completion.
    const allFollowed = partition.following.length > 0 && partition.toFollow.length === 0;
    // Spinner only: the heading appears with the suggestions, not before them.
    if (isLoading) {
        return (
            <div className={cn('w-full', className)}>
                <FeedLoadingIndicator />
            </div>
        );
    }

    // No suggestions: the same standard empty state the other Following tabs show.
    if (!suggested?.length) {
        return (
            <NoResultsFallback className={className} message={<Trans>There is no data available for display.</Trans>} />
        );
    }

    // Rendered only while actionable (or mid-Follow-all): the pure bind-guide mode (email-only)
    // hides it instead of showing a permanently disabled button.
    const showFollowAll = followAll.isPending || allFollowed || partition.toFollow.length > 0;

    return (
        <div className={cn('w-full', className)}>
            <div className="mb-3 flex items-center justify-between gap-2 px-4">
                <h2 className="text-lg font-bold text-main">
                    <Trans>Suggested accounts</Trans>
                </h2>
                {showFollowAll ? (
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        className="flex-none"
                        disabled={followAll.isPending || allFollowed || !partition.toFollow.length}
                        onClick={() => followAll.mutate(partition.toFollow)}
                    >
                        {followAll.isPending ? (
                            <LoadingIcon size="sm" />
                        ) : allFollowed ? (
                            <Trans>All followed</Trans>
                        ) : (
                            <Trans>Follow all</Trans>
                        )}
                    </ActionButton>
                ) : null}
            </div>
            {suggested.map((profile) => (
                <SuggestedProfileRow key={`${profile.source}-${profile.profileId}`} profile={profile} />
            ))}
        </div>
    );
});
