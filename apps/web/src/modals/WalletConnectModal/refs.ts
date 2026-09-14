import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

import type { WalletConnectModalCloseProps, WalletConnectModalOpenProps } from '#/types/walletConnect.js';

export type { WalletConnectModalCloseProps, WalletConnectModalOpenProps };

export type WalletConnectModalRefType = SingletonModalRefCreator<
    WalletConnectModalOpenProps | void,
    WalletConnectModalCloseProps | void
>;

export const WalletConnectModalRef = new SingletonModal<
    WalletConnectModalOpenProps | void,
    WalletConnectModalCloseProps | void
>();
