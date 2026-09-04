import { CHAIN_ICON_BASE_URL } from '@dimensiondev/constants/static';
import { NetworkType } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

export function resolveNetworkIcon(networkType: NetworkType, isDarkMode: boolean) {
    switch (networkType) {
        case NetworkType.Solana:
            return `${CHAIN_ICON_BASE_URL}/solana.png`;
        case NetworkType.Ethereum:
            return isDarkMode
                ? `${CHAIN_ICON_BASE_URL}/ethereum.dark.png`
                : `${CHAIN_ICON_BASE_URL}/ethereum.light.png`;
        default:
            safeUnreachable(networkType);
            return null;
    }
}
