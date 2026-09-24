import { Source, WatchType } from '@dimensiondev/enums';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';

import { getDisplayInfoName } from '#/helpers/getDisplayInfoName.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import type { FireflyDisplayInfo } from '#/providers/types/Firefly.js';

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

/** Shared identity resolution for wallet-keyed feed activities: prefers the linked social identity in `displayInfo` over the raw wallet address. */
export function resolveTraderIdentity(
    walletAddress: string,
    displayInfo: FireflyDisplayInfo | null | undefined,
): {
    displayName: string;
    avatarUrl: string;
    source?: Source;
} {
    const addressName = formatAddress(walletAddress, 4);
    const walletAvatarUrl = getStampAvatarByProfileId(Source.Wallet, walletAddress);

    return {
        displayName: shortAddress(getDisplayInfoName(displayInfo) || addressName),
        avatarUrl: displayInfo?.avatar || walletAvatarUrl,
        source: displayInfo?.type ? SOURCE_BY_WATCH_TYPE[displayInfo.type] : undefined,
    };
}
