import { type ProfileSource, Source, WatchType } from '@dimensiondev/enums';
import { formatAddress } from '@dimensiondev/web3/utils';

import type { FollowingSource } from '#/providers/types/Firefly.js';
import type { TokenHolderItem, TokenHolderPlatform } from '#/providers/types/TokenHolder.js';

export interface HolderDisplay {
    /** The most human-readable name the backend display info can offer. */
    primaryName: string;
    avatar?: string;
    /** Platform the primary name was resolved from — drives the badge next to the name. */
    source?: ProfileSource;
}

const SOCIAL_PLATFORMS: readonly TokenHolderPlatform[] = ['twitter', 'farcaster', 'lens'];

const NAME_SOURCE: Partial<Record<TokenHolderPlatform, ProfileSource>> = {
    firefly: Source.Firefly,
    twitter: Source.Twitter,
    farcaster: Source.Farcaster,
    lens: Source.Lens,
};

/**
 * Resolve a holder row's name/avatar from `owerDisplayInfo`. Social platforms
 * (X / Farcaster / Lens) show their handle, Firefly shows the profile name, and
 * plain wallets fall back to ENS then a truncated address.
 */
export function resolveHolderDisplay(item: TokenHolderItem): HolderDisplay {
    const info = item.owerDisplayInfo;
    const avatar = info?.avatarUrl || undefined;
    const fallbackName = formatAddress(item.address, 4);
    if (!info) return { primaryName: fallbackName };
    const source = NAME_SOURCE[info.platform];

    if (info.platform === 'firefly') {
        return { primaryName: info.name || info.handle || info.ensHandle || fallbackName, avatar, source };
    }
    if (SOCIAL_PLATFORMS.includes(info.platform)) {
        return { primaryName: info.handle || info.name || info.ensHandle || fallbackName, avatar, source };
    }
    // evm / solana
    return { primaryName: info.ensHandle || info.name || info.handle || fallbackName, avatar };
}

/** Which "Following on …" badge a holder row should show, derived from the first following source. */
export type HolderFollowingBadge = 'x' | 'farcaster' | 'lens';

export function resolveFollowingBadge(source?: FollowingSource): HolderFollowingBadge | null {
    if (!source) return null;

    switch (source.type) {
        case WatchType.Twitter:
            return 'x';
        case WatchType.Farcaster:
            return 'farcaster';
        case WatchType.Lens:
            return 'lens';
        default:
            return null;
    }
}
