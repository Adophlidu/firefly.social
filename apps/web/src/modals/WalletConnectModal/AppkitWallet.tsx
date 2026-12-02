import {
    AssetUtil as CoreAssetUtil,
    ConnectionController as CoreConnectionController,
    RouterController as CoreRouterController,
} from '@reown/appkit-controllers';
import { memo } from 'react';
import urlcat from 'urlcat';

import { WalletChainConfig, walletConnectId, type WalletId } from '#/constants/reown.js';
import type { AppkitWalletItem } from '#/hooks/appkit/useAppkitWalletList.js';
import { WalletConnectContext } from '#/hooks/useWalletConnectContext.js';
import { findConnectorByWallet } from '#/modals/WalletConnectModal/findConnectorByWallet.js';
import { walletRouter } from '#/modals/WalletConnectModal/routes.js';
import { selectWallet } from '#/modals/WalletConnectModal/selectWallet.js';
import { WalletItem } from '#/modals/WalletConnectModal/WalletItem.js';
import type { ChainNamespace } from '#/types/utility.js';

interface AppkitWalletProps {
    item: AppkitWalletItem;
}

function onWalletClick(item: AppkitWalletItem, chainNamespace?: ChainNamespace | null) {
    const { subtype, wallet } = item;
    const walletName = wallet.name ? encodeURIComponent(wallet.name) : undefined;

    if (subtype === 'featured' || subtype === 'recent') {
        selectWallet(wallet, chainNamespace);
        return;
    }

    if (subtype === 'custom') {
        CoreRouterController.state.data = { wallet, redirectView: undefined };
        walletRouter.navigate({
            to: urlcat('/connecting-wc', { name: walletName }),
        });
        return;
    }

    const connector = findConnectorByWallet(wallet, chainNamespace);
    if (connector) {
        CoreRouterController.state.data = { connector, redirectView: undefined };
        walletRouter.navigate({ to: urlcat('/connecting', { name: walletName }) });
    } else {
        CoreRouterController.state.data = { wallet, redirectView: undefined };
        walletRouter.navigate({
            to: urlcat('/connecting-wc', { name: walletName }),
        });
    }
}

export const AppkitWallet = memo<AppkitWalletProps>(function AppkitWallet({ item }) {
    const { chainNamespace } = WalletConnectContext.useContainer();
    const wallet = item.wallet;
    const imageSrc = CoreAssetUtil.getWalletImage(wallet);
    const hasWcConnection = CoreConnectionController.hasAnyConnection(walletConnectId);

    return (
        <WalletItem
            data-wallet-type={`wallet-${item.subtype}`}
            installed={false}
            disabled={hasWcConnection}
            name={wallet.name}
            icon={imageSrc}
            chains={WalletChainConfig[wallet.id as WalletId] || []}
            onClick={() => onWalletClick(item, chainNamespace)}
        />
    );
});
