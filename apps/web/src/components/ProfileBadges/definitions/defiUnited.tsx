import { Source } from '@dimensiondev/enums';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

import {
    type BadgeLevelPlatform,
    type DefiUnitedBadgeInfo,
    fetchDefiUnitedBadgeLevel,
} from '#/batches/fetchDefiUnitedBadgeLevel.js';
import { type ProfileBadgeDefinition, ProfileBadgeSurface } from '#/components/ProfileBadges/types.js';

const SOURCE_TO_PLATFORM: Partial<Record<Source, BadgeLevelPlatform>> = {
    [Source.Farcaster]: 'farcaster',
    [Source.Lens]: 'lens',
    [Source.Twitter]: 'twitter',
    [Source.Bsky]: 'bsky',
};

// Query keys match the cache entries fetchDefiUnitedBadgeLevel hydrates.
export const defiUnitedBadge: ProfileBadgeDefinition<DefiUnitedBadgeInfo> = {
    key: 'defiunited',
    surfaces: [ProfileBadgeSurface.ProfilePage],
    query(target) {
        if (target.type === 'wallet') {
            if (!isValidAddressEthereum(target.address)) return null;
            const address = target.address.toLowerCase();
            return {
                queryKey: ['defiunited-badge', address],
                queryFn: () => fetchDefiUnitedBadgeLevel('eth', address),
            };
        }

        if (target.type !== 'profile') return null;
        const { source, profileId } = target.profile;
        const platform = SOURCE_TO_PLATFORM[source];
        if (!platform) return null;
        return {
            queryKey: ['defiunited-badge-profile', source, profileId],
            queryFn: () => fetchDefiUnitedBadgeLevel(platform, profileId),
        };
    },
    render(info, className) {
        return <DefiUnitedBadge tier={info.tier} symbol={info.symbol} amount={info.amount} className={className} />;
    },
};
