import { defiUnitedBadge } from '#/components/ProfileBadges/definitions/defiUnited.js';
import { farcasterOgBadge } from '#/components/ProfileBadges/definitions/farcasterOg.js';
import { yearReviewHatBadge } from '#/components/ProfileBadges/definitions/yearReviewHat.js';
import type { ProfileBadgeDefinition } from '#/components/ProfileBadges/types.js';

/** Campaign badges, rendered in this order wherever <ProfileBadges> is placed. */
export const PROFILE_BADGES: Array<ProfileBadgeDefinition<unknown>> = [
    defiUnitedBadge,
    farcasterOgBadge,
    yearReviewHatBadge,
];
