import type { ClickOrigin, NetworkType } from '@dimensiondev/enums';

export interface WalletConnectModalOpenProps {
    origin?: ClickOrigin;
    networkType?: NetworkType;
    customTitle?: string;
}

export interface WalletConnectModalCloseProps {
    networkType: NetworkType;
    address?: string;
}
