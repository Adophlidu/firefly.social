'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { openAndWaitForCloseLoginModal } from '#/controllers/openLoginModal.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { partitionSuggestedFollows } from '#/helpers/partitionSuggestedFollows.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useFollowAllSuggested } from '#/hooks/useFollowAllSuggested.js';
import { useSuggestedFollowProfiles } from '#/hooks/useSuggestedFollowProfiles.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

/** The signup card lists fewer than the feed guide. */
const SIGNUP_ROW_LIMIT = 5;
const BIND_SOURCES = [Source.Bsky, Source.Farcaster, Source.Lens] as const;

interface SuggestedRowProps {
    profile: Profile;
    bound: boolean;
    pending: boolean;
    onFollow: (profile: Profile) => void;
}

/** The signup card's own row: fixed light colors, because the card stays white in dark mode. */
const SuggestedRow = memo(function SuggestedRow({ profile, bound, pending, onFollow }: SuggestedRowProps) {
    const following = !!profile.viewerContext?.following;
    return (
        <div className="flex items-center gap-3 rounded-2xl bg-[#F6F8FA] p-2">
            <Avatar className="shrink-0 rounded-full" src={profile.pfp} size={36} alt={profile.displayName} />
            <div className="min-w-0 grow">
                <p className="truncate text-sm font-medium text-[#171717]">{profile.displayName || profile.handle}</p>
                <p className="truncate text-sm text-[#6b6b6b]">@{getProfileDisplayHandle(profile)}</p>
            </div>
            <button
                type="button"
                className="flex h-8 min-w-24 shrink-0 items-center justify-center rounded-full px-2 text-sm font-medium disabled:opacity-50"
                style={{ backgroundColor: following ? '#E8E8E8' : '#171717', color: following ? '#171717' : '#fff' }}
                disabled={pending || following}
                onClick={async () => {
                    // No account on that source: bind it first.
                    if (!bound) {
                        await openAndWaitForCloseLoginModal({
                            source: profile.source,
                            options: { noBackButton: true },
                        });
                        return;
                    }
                    onFollow(profile);
                }}
            >
                {pending ? (
                    <LoadingIcon size="sm" className="text-white" />
                ) : following ? (
                    <Trans>Following</Trans>
                ) : bound ? (
                    <Trans>Follow</Trans>
                ) : (
                    <Trans>Bind to follow</Trans>
                )}
            </button>
        </div>
    );
});

/** The platforms' suggestion list in the signup card's own light styling. */
export const SuggestedFollowsSection = memo(function SuggestedFollowsSection() {
    const profilesAll = useCurrentProfilesAll();
    const { data: suggested, isLoading } = useSuggestedFollowProfiles();
    const follow = useFollowAllSuggested();

    const rows = useMemo(() => (suggested ?? []).slice(0, SIGNUP_ROW_LIMIT), [suggested]);

    const boundSources = useMemo(() => {
        const bound = new Set<SocialSource>();
        for (const source of BIND_SOURCES) {
            if (profilesAll[source]?.profileId) bound.add(source);
        }

        return bound;
    }, [profilesAll]);

    const partition = useMemo(() => partitionSuggestedFollows(rows, boundSources), [rows, boundSources]);

    if (isLoading) {
        return (
            <div className="flex justify-center p-4">
                <LoadingIcon size="lg" className="text-[#171717]" />
            </div>
        );
    }
    if (!rows.length) return null;

    return (
        <div className="mt-8">
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#171717]">
                    <Trans>Suggested accounts</Trans>
                </h2>
                <button
                    type="button"
                    className="text-sm font-medium text-[#171717] underline disabled:opacity-50"
                    disabled={follow.isPending || !partition.toFollow.length}
                    onClick={() => follow.mutate(partition.toFollow)}
                >
                    {follow.isPending ? (
                        <LoadingIcon size="sm" className="text-[#171717]" />
                    ) : (
                        <Trans>Follow all</Trans>
                    )}
                </button>
            </div>
            <div className="flex flex-col gap-2">
                {rows.map((profile) => (
                    <SuggestedRow
                        key={`${profile.source}-${profile.profileId}`}
                        profile={profile}
                        bound={boundSources.has(profile.source)}
                        pending={follow.isPending}
                        onFollow={(p) => follow.mutate([p])}
                    />
                ))}
            </div>
        </div>
    );
});
