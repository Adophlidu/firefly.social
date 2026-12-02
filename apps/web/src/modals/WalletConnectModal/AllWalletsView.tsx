import { ConnectorController as CoreConnectorController } from '@reown/appkit-controllers';
import { memo, useEffect } from 'react';

import { WalletConnectContext } from '#/hooks/useWalletConnectContext.js';
import { selectWallet } from '#/modals/WalletConnectModal/selectWallet.js';

export default memo(function AllWalletsView() {
    const { chainNamespace } = WalletConnectContext.useContainer();

    useEffect(() => {
        const original = CoreConnectorController.selectWalletConnector;
        CoreConnectorController.selectWalletConnector = (wallet) => selectWallet(wallet, chainNamespace);
        return () => {
            CoreConnectorController.selectWalletConnector = original;
        };
    }, [chainNamespace]);

    return <w3m-all-wallets-view />;
});
