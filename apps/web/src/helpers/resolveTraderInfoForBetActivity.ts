import { Source, WatchType } from '@dimensiondev/enums';
import { formatAddress, isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils';

import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

const SOURCE_BY_WATCH_TYPE: Partial<Record<WatchType, Source>> = {
    [WatchType.Twitter]: Source.Twitter,
    [WatchType.Lens]: Source.Lens,
    [WatchType.Farcaster]: Source.Farcaster,
    [WatchType.Bluesky]: Source.Bsky,
};

function shortAddress(address: string) {
    if (isValidAddressEthereum(address) || isValidAddressSolana(address)) {
        return formatAddress(address, 4);
    }

    return address;
}

export function resolveBetActivityTraderInfo(activity: BetsActivity): {
    displayName: string;
    avatarUrl: string;
    source?: Source;
} {
    const walletAddress = activity.proxyWallet || activity.wallet;
    const addressName = formatAddress(walletAddress, 4);
    const walletAvatarUrl = getStampAvatarByProfileId(Source.Wallet, walletAddress);
    const displayInfo = activity.displayInfo;

    return {
        displayName: shortAddress(displayInfo?.name || displayInfo?.handle || addressName),
        avatarUrl: displayInfo?.avatar || walletAvatarUrl,
        source: displayInfo?.type ? SOURCE_BY_WATCH_TYPE[displayInfo.type] : undefined,
    };
}
