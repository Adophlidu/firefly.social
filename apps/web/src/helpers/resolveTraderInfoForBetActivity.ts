import { Source } from '@dimensiondev/enums';
import { formatAddress, isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils';

import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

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

    if (activity.displayInfo?.fireflyUid) {
        return {
            displayName: shortAddress(
                activity.displayInfo.fireflyName || activity.displayInfo.ensHandle || addressName,
            ),
            avatarUrl: activity.displayInfo.fireflyAvatarUrl || activity.displayInfo.avatarUrl || walletAvatarUrl,
            source: Source.Firefly,
        };
    }

    return {
        displayName: activity.displayInfo?.ensHandle || addressName,
        avatarUrl: walletAvatarUrl,
    };
}
