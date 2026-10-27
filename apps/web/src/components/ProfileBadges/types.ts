import type { QueryKey } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import type { Profile } from '#/providers/types/SocialMedia.js';

/** Where a name is rendered. Each badge lists the surfaces it appears on. */
export enum ProfileBadgeSurface {
    /** Author line of a post in timelines and post detail. */
    Post = 'post',
    /** Profile hover card. */
    HoverCard = 'hover-card',
    /** Header of a social or wallet profile page. */
    ProfilePage = 'profile-page',
    /** Prediction, swap and other on-chain activity rows. */
    Activity = 'activity',
}

/** Who a badge is looked up for: a social profile, or a wallet address shown without one. */
export type ProfileBadgeTarget = { type: 'profile'; profile: Profile } | { type: 'wallet'; address: string };

export interface ProfileBadgeQuery<T> {
    queryKey: QueryKey;
    queryFn: () => Promise<T | null>;
}

/**
 * One campaign badge shown next to a name. Adding a badge is one definition plus one line in
 * `registry.ts`; retiring it is the reverse. Platform verification marks stay in ProfileVerifyBadge.
 */
export interface ProfileBadgeDefinition<T> {
    key: string;
    /** Surfaces the badge appears on; it is neither requested nor rendered anywhere else. */
    surfaces: ProfileBadgeSurface[];
    /** Turns the badge off without removing its code, e.g. once a campaign ends. */
    enabled?(): boolean;
    /** Returns null when the badge never applies to this target, so no request is made. */
    query(target: ProfileBadgeTarget): ProfileBadgeQuery<T> | null;
    /** `target` is the profile or wallet the badge belongs to, e.g. to tell the viewer's own profiles apart. */
    render(data: T, className: string | undefined, target: ProfileBadgeTarget): ReactNode;
}
