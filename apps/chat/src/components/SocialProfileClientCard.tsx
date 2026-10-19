'use client';

import {
    parseSocialProfilePayload,
    SocialProfileCard,
    type SocialProfileCardData,
} from '@dimensiondev/ui/SocialProfileCard';
import { memo, type ReactNode, useEffect, useState } from 'react';

import {
    farcasterCountsQuery,
    fetchFarcasterProfileCounts,
    type SocialProfileCounts,
} from '#/lib/socialProfileCounts.js';

export function renderSocialProfileClientCard(
    name: string,
    payload: Record<string, unknown>,
    options?: { compact?: boolean },
): ReactNode | undefined {
    if (name !== '@firefly/social-profile') return undefined;
    const data = parseSocialProfilePayload(payload);
    if (!data) return null;
    return <SocialProfileClientCard data={data} compact={options?.compact} />;
}

export const SocialProfileClientCard = memo(function SocialProfileClientCard({
    data,
    compact,
}: {
    data: SocialProfileCardData;
    compact?: boolean;
}) {
    const query = farcasterCountsQuery(data);
    const fid = query?.fid;
    const handle = query?.handle;
    const [counts, setCounts] = useState<SocialProfileCounts | null>(null);

    useEffect(() => {
        if (!fid && !handle) return;
        const controller = new AbortController();
        setCounts(null);
        void fetchFarcasterProfileCounts({ fid, handle }, controller.signal).then(
            (next) => {
                if (!controller.signal.aborted) setCounts(next);
            },
            (error: unknown) => {
                if (error instanceof DOMException && error.name === 'AbortError') return;
            },
        );
        return () => controller.abort();
    }, [fid, handle]);

    const merged: SocialProfileCardData = counts
        ? {
              ...data,
              followerCount: data.followerCount ?? counts.followerCount,
              followingCount: data.followingCount ?? counts.followingCount,
          }
        : data;

    return <SocialProfileCard data={merged} compact={compact} />;
});
