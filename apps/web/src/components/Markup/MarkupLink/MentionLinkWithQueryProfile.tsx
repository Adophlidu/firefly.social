import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { MentionLink } from '@dimensiondev/ui/MentionLink';
import { useQueries } from '@tanstack/react-query';
import { compact, first } from 'lodash-es';
import { memo, type ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { ProfileTippy } from '#/components/Profile/ProfileTippy.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { convertBskyHandleToDid } from '#/providers/bsky/convertBskyHandleToDid.js';

/** A mention the source already resolved; skips the lookup. */
export interface ResolvedMention {
    id: string;
    handle: string;
    displayHandle?: string;
    href: string;
}

interface Props {
    handle: string;
    className?: string;
    source: SocialSource;
    fallback?: ReactNode;
    resolved?: ResolvedMention;
}

/**
 * Renders both resolved and looked-up mentions, so the chip keeps the same element type when a
 * refreshed profile flips a bio mention between the two; a remount would close an open hover card.
 */
export const MentionLinkWithQueryProfile = memo<Props>(function MentionLinkWithQueryProfile({
    handle,
    className,
    source,
    fallback = null,
    resolved,
}) {
    const profile = useQueries({
        queries: [
            {
                queryKey: ['handle', Source.Bsky, handle],
                async queryFn() {
                    const did = await convertBskyHandleToDid(handle);
                    if (!did) return null;
                    return { source: Source.Bsky, profileId: did, handle } as const;
                },
                enabled: !resolved && source === Source.Bsky && !!handle,
                staleTime: STALE_TIMES.HOUR_1,
                refetchOnReconnect: false,
                refetchOnWindowFocus: false,
                refetchOnMount: false,
            },
            {
                queryKey: ['profile', source, handle],
                async queryFn() {
                    return resolveSocialMediaProvider(source).getProfileByIdOrHandle(handle);
                },
                enabled: !resolved && !!handle && source !== Source.Bsky,
                retry: false,
                staleTime: STALE_TIMES.HOUR_1,
                refetchOnReconnect: false,
                refetchOnWindowFocus: false,
                refetchOnMount: false,
            },
        ],
        combine(queries) {
            return first(compact(queries.map((query) => query.data)));
        },
    });
    const target =
        resolved ?? (profile ? { id: profile.profileId, handle: profile.handle, href: getProfileUrl(profile) } : null);
    if (!target) return fallback;
    return (
        <ProfileTippy identity={{ source, id: target.id }}>
            <MentionLink
                handle={target.handle}
                displayHandle={target.displayHandle}
                href={target.href}
                className="inline-block"
                LinkComponent={Link}
            />
        </ProfileTippy>
    );
});
