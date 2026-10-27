'use client';

import { useQueries } from '@tanstack/react-query';
import { Fragment, memo } from 'react';

import { PROFILE_BADGES } from '#/components/ProfileBadges/registry.js';
import type { ProfileBadgeSurface, ProfileBadgeTarget } from '#/components/ProfileBadges/types.js';

interface ProfileBadgesProps {
    surface: ProfileBadgeSurface;
    target: ProfileBadgeTarget;
    /** Applied to each badge, so it lines up with the badges around it. */
    className?: string;
}

export const ProfileBadges = memo(function ProfileBadges({ surface, target, className }: ProfileBadgesProps) {
    const entries = PROFILE_BADGES.flatMap((definition) => {
        if (!definition.surfaces.includes(surface)) return [];
        if (definition.enabled && !definition.enabled()) return [];
        const query = definition.query(target);
        return query ? [{ definition, query }] : [];
    });

    const results = useQueries({
        queries: entries.map(({ query }) => ({
            ...query,
            refetchOnMount: false,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
        })),
    });

    return entries.map(({ definition }, i) => {
        const data = results[i]?.data;
        return data ? <Fragment key={definition.key}>{definition.render(data, className, target)}</Fragment> : null;
    });
});
