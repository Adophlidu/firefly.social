import type { ConnectorWithProviders, WcWallet } from '@reown/appkit';
import {
    ApiController as CoreApiController,
    ConnectorController as CoreConnectorController,
    CoreHelperUtil,
} from '@reown/appkit-controllers';
import { useEffect, useMemo, useState } from 'react';

import { WalletChainConfig, walletConnectId, type WalletId } from '#/constants/reown.js';
import { ConnectorUtil } from '#/libs/appkit/ConnectorUtil.js';
import type { ChainNamespace } from '#/types/utility.js';

export interface AppkitConnectorItem {
    kind: 'connector';
    subtype: 'injected' | 'announced' | 'multiChain' | 'external' | 'walletConnect';
    connector: ConnectorWithProviders;
}
export interface AppkitWalletItem {
    kind: 'wallet';
    subtype: 'featured' | 'recommended' | 'custom' | 'recent';
    wallet: WcWallet;
}

function resolveConnectorSubtype(connector: ConnectorWithProviders): AppkitConnectorItem['subtype'] | null {
    switch (connector.type) {
        case 'ANNOUNCED':
            return 'announced';
        case 'INJECTED':
            return 'injected';
        case 'EXTERNAL':
            return 'external';
        case 'WALLET_CONNECT':
            return 'walletConnect';
        default:
            return null;
    }
}

function isWalletSupportingNamespace(wallet: WcWallet, chainNamespace: ChainNamespace): boolean {
    const configuredChains = WalletChainConfig[wallet.id as WalletId];
    if (configuredChains) {
        return configuredChains.includes(chainNamespace);
    }
    if (wallet.chains?.length) {
        return wallet.chains.some((chain) => chain.startsWith(`${chainNamespace}:`));
    }
    return true;
}

export function buildAppkitWalletList(
    connectors: ConnectorWithProviders[],
    recommended: WcWallet[],
    featured: WcWallet[],
    chainNamespace?: ChainNamespace | null,
): Array<AppkitConnectorItem | AppkitWalletItem> {
    const items: Array<AppkitConnectorItem | AppkitWalletItem> = [];

    const byType = ConnectorUtil.getConnectorsByType(connectors, recommended, featured);
    const announced = ConnectorUtil.processConnectorsByType(
        byType.announced.filter((c) => c.id !== walletConnectId && (!chainNamespace || c.chain === chainNamespace)),
    );
    const injected = ConnectorUtil.processConnectorsByType(
        byType.injected.filter((c) => !chainNamespace || c.chain === chainNamespace),
    );
    const multiChain = ConnectorUtil.processConnectorsByType(
        byType.multiChain.filter((c) => c.name !== 'WalletConnect'),
        false,
    );

    if (chainNamespace) {
        multiChain.forEach((c) => {
            const matched = c.connectors?.find((sub) => sub.chain === chainNamespace);
            if (!matched || matched.id === walletConnectId || !ConnectorUtil.showConnector(matched)) return;
            const subtype = resolveConnectorSubtype(matched);
            if (subtype) {
                items.push({ kind: 'connector', subtype, connector: matched });
            }
        });
    } else {
        multiChain.forEach((c) => items.push({ kind: 'connector', subtype: 'multiChain', connector: c }));
    }

    announced.forEach((c) => items.push({ kind: 'connector', subtype: 'announced', connector: c }));
    injected.forEach((c) => items.push({ kind: 'connector', subtype: 'injected', connector: c }));

    const filteredFeatured = chainNamespace
        ? byType.featured.filter((w) => isWalletSupportingNamespace(w, chainNamespace))
        : byType.featured;
    filteredFeatured.forEach((w) => items.push({ kind: 'wallet', subtype: 'featured', wallet: w }));

    const isMobile = CoreHelperUtil.isMobile();
    const wcConnector = connectors.find((c) => c.id === walletConnectId);
    if (!isMobile && wcConnector) {
        items.push({ kind: 'connector', subtype: 'walletConnect', connector: wcConnector });
    }

    return items;
}

export function useAppkitWalletList(chainNamespace?: ChainNamespace | null) {
    const [connectors, setConnectors] = useState(CoreConnectorController.state.connectors);
    const [recommended, setRecommended] = useState(CoreApiController.state.recommended);
    const [featured, setFeatured] = useState(CoreApiController.state.featured);

    // state listener
    useEffect(() => {
        const unsubscribes = [
            CoreConnectorController.subscribeKey('connectors', (val) => setConnectors(val)),
            CoreApiController.subscribeKey('recommended', (val) => setRecommended(val)),
            CoreApiController.subscribeKey('featured', (val) => setFeatured(val)),
        ];

        return () => {
            unsubscribes.forEach((unsubscribe) => unsubscribe());
        };
    }, []);

    return useMemo(
        () => buildAppkitWalletList(connectors, recommended, featured, chainNamespace),
        [connectors, recommended, featured, chainNamespace],
    );
}
