import { PredictionPlatform, Source } from '@dimensiondev/enums';
import { pickWalletProfileByAddress } from '@dimensiondev/web3/resolvers/pickWalletProfileByAddress';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { useQuery } from '@tanstack/react-query';

import { extractFallbackInfo } from '#/helpers/extractFallbackInfo.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { getWalletProfileInfoList } from '#/providers/firefly/prediction/getWalletProfileInfoList.js';

export interface OwnerProfile {
    displayName: string;
    avatarUrl: string;
    /** The owner's wallet profile page; `null` when the name does not come from a Firefly profile. */
    href: string | null;
}

interface RenaissOwnerFallback {
    username?: string | null;
    avatarUrl?: string | null;
}

/**
 * Resolves who owns a card (FW-8221 D3): the Firefly profile bound to the wallet (the lookup the
 * Polymarket profile uses), then the Renaiss username, then the shortened address.
 */
export function useOwnerProfile(address: string | null | undefined, renaissOwner?: RenaissOwnerFallback | null) {
    const query = useQuery({
        enabled: !!address,
        queryKey: ['cards', 'owner-profile', address?.toLowerCase() ?? null],
        staleTime: 1000 * 60 * 5,
        queryFn: async () => {
            if (!address) return null;
            const response = await getWalletProfileInfoList(address, PredictionPlatform.Polymarket);
            const profile = pickWalletProfileByAddress(response?.data?.walletAddress, address);
            if (!profile) return null;
            const info = extractFallbackInfo(profile);
            // A bare wallet entry (no ENS) carries no name; let the Renaiss username win over it.
            return info.name ? { name: info.name, avatar: info.avatar ?? null } : null;
        },
    });

    const stampAvatar = address ? getStampAvatarByProfileId(Source.Wallet, address) : '';
    const firefly = query.data;

    let profile: OwnerProfile | null = null;
    if (address) {
        if (firefly) {
            profile = {
                displayName: firefly.name,
                avatarUrl: firefly.avatar || stampAvatar,
                href: getProfileUrl({ source: Source.Wallet, profileId: address }) || null,
            };
        } else if (renaissOwner?.username) {
            profile = {
                displayName: renaissOwner.username,
                avatarUrl: renaissOwner.avatarUrl || stampAvatar,
                href: null,
            };
        } else {
            profile = { displayName: formatAddressEthereum(address, 4), avatarUrl: stampAvatar, href: null };
        }
    }

    return { profile, isLoading: query.isLoading };
}
