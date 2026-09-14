import { type ProfileSource, Source, WatchType } from '@dimensiondev/enums';
import { formatAddress } from '@dimensiondev/web3/utils';

import type { FollowingSource } from '#/providers/types/Firefly.js';
import type { TokenHolderItem, TokenHolderPlatform } from '#/providers/types/TokenHolder.js';

export interface HolderDisplay {
    /** The most human-readable name the backend display info can offer. */
    primaryName: string;
    /** Whether primaryName is a real name/handle — false when it's the truncated-address fallback. */
    hasName: boolean;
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
    if (!info) return { primaryName: fallbackName, hasName: false };
    const source = NAME_SOURCE[info.platform];

    // Priority order differs per platform: firefly leads with the profile name,
    // social platforms with the handle, plain wallets with ENS.
    let nameFields: Array<string | undefined>;
    if (info.platform === 'firefly') {
        nameFields = [info.name, info.handle, info.ensHandle];
    } else if (SOCIAL_PLATFORMS.includes(info.platform)) {
        nameFields = [info.handle, info.name, info.ensHandle];
    } else {
        // evm / solana
        nameFields = [info.ensHandle, info.name, info.handle];
    }
    const primaryName = nameFields.find(Boolean) || fallbackName;
    return { primaryName, hasName: primaryName !== fallbackName, avatar, source };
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
