import { Source } from '@dimensiondev/enums';
import { AvatarChristmasHat } from '@dimensiondev/ui/AvatarChristmasHat';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

import { fetchYearReviewHat } from '#/batches/fetchYearReviewHat.js';
import {
    type ProfileBadgeDefinition,
    ProfileBadgePlacement,
    ProfileBadgeSurface,
    type ProfileBadgeTarget,
} from '#/components/ProfileBadges/types.js';
import type { YearReviewHatIdentity, YearReviewHatPlatform } from '#/providers/firefly/endpoint/checkYearReviewHats.js';

// Longer ids are rejected by the endpoint.
const MAX_ID_LENGTH = 256;

const PLATFORM_BY_SOURCE: Partial<Record<Source, YearReviewHatPlatform>> = {
    [Source.Twitter]: 'twitter',
    [Source.Farcaster]: 'farcaster',
    [Source.Lens]: 'lens',
    [Source.Bsky]: 'bsky',
};

/** Exported for tests. */
export function resolveYearReviewHatIdentity(target: ProfileBadgeTarget): YearReviewHatIdentity | null {
    const identity: YearReviewHatIdentity | null = (() => {
        switch (target.type) {
            case 'firefly':
                return { platform: 'account', platform_id: target.uid };
            case 'wallet':
                // EVM addresses are case-insensitive, Solana addresses are not.
                return {
                    platform: 'wallet',
                    platform_id: isValidAddressEthereum(target.address) ? target.address.toLowerCase() : target.address,
                };
            case 'profile': {
                const platform = PLATFORM_BY_SOURCE[target.profile.source];
                if (!platform) return null;
                const id = target.profile.profileId;
                return { platform, platform_id: platform === 'lens' ? id.toLowerCase() : id };
            }
        }
    })();
    if (!identity?.platform_id || identity.platform_id.length > MAX_ID_LENGTH) return null;
    return identity;
}

/** A Santa hat over the avatar of everyone whose Firefly account generated its 2026 year review. */
export const yearReviewHatBadge: ProfileBadgeDefinition<boolean> = {
    key: 'year-review-hat-2026',
    placement: ProfileBadgePlacement.Avatar,
    surfaces: [ProfileBadgeSurface.Post, ProfileBadgeSurface.HoverCard, ProfileBadgeSurface.ProfilePage],
    query(target) {
        const identity = resolveYearReviewHatIdentity(target);
        if (!identity) return null;
        return {
            queryKey: ['year-review-hat-2026', identity.platform, identity.platform_id],
            queryFn: () => fetchYearReviewHat(identity),
        };
    },
    render(_worn, className) {
        return <AvatarChristmasHat className={className} />;
    },
};
