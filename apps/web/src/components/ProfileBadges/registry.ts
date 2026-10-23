import { defiUnitedBadge } from '#/components/ProfileBadges/definitions/defiUnited.js';
import type { ProfileBadgeDefinition } from '#/components/ProfileBadges/types.js';

/** Campaign badges, rendered in this order wherever <ProfileBadges> is placed. */
export const PROFILE_BADGES: Array<ProfileBadgeDefinition<unknown>> = [defiUnitedBadge];
