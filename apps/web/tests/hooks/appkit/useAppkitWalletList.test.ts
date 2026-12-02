import type { ConnectorWithProviders, WcWallet } from '@reown/appkit';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { walletConnectId, WalletId } from '#/constants/reown.js';

const mocks = vi.hoisted(() => ({
    isMobile: false,
    excludedWallets: [] as Array<{ name?: string; rdns?: string }>,
    connectors: [] as ConnectorWithProviders[],
}));

vi.mock('@reown/appkit-controllers', () => ({
    ApiController: {
        state: {
            get excludedWallets() {
                return mocks.excludedWallets;
            },
            recommended: [],
            featured: [],
        },
        subscribeKey: vi.fn(() => vi.fn()),
    },
    ConnectionController: {
        checkInstalled: vi.fn(() => true),
    },
    ConnectorController: {
        state: {
            get connectors() {
                return mocks.connectors;
            },
        },
        subscribeKey: vi.fn(() => vi.fn()),
    },
    CoreHelperUtil: {
        isMobile: () => mocks.isMobile,
    },
    OptionsController: {
        state: {
            customWallets: [],
            enableEIP6963: true,
        },
    },
    StorageUtil: {
        getRecentWallets: vi.fn(() => []),
    },
}));

const { buildAppkitWalletList } = await import('#/hooks/appkit/useAppkitWalletList.js');

function createConnector(
    overrides: Partial<ConnectorWithProviders> & Pick<ConnectorWithProviders, 'id' | 'name' | 'type' | 'chain'>,
): ConnectorWithProviders {
    return {
        ...overrides,
    };
}

function createWallet(overrides: Partial<WcWallet> & Pick<WcWallet, 'id' | 'name'>): WcWallet {
    return {
        ...overrides,
    } as WcWallet;
}

describe('buildAppkitWalletList', () => {
    const okxEvm = createConnector({
        id: 'com.okex.wallet',
        name: 'OKX Wallet',
        type: 'ANNOUNCED',
        chain: 'eip155',
        info: { rdns: 'com.okex.wallet' },
    });
    const okxSolana = createConnector({
        id: 'okx-solana',
        name: 'OKX Wallet',
        type: 'INJECTED',
        chain: 'solana',
    });
    const okxMultiChain = createConnector({
        id: 'com.okex.wallet',
        name: 'OKX Wallet',
        type: 'MULTI_CHAIN',
        chain: 'eip155',
        connectors: [okxEvm, okxSolana],
    });
    const rabbyEvm = createConnector({
        id: 'io.rabby',
        name: 'Rabby Wallet',
        type: 'ANNOUNCED',
        chain: 'eip155',
        info: { rdns: 'io.rabby' },
    });
    const backpackSolana = createConnector({
        id: 'backpack',
        name: 'Backpack',
        type: 'INJECTED',
        chain: 'solana',
    });
    const wcConnector = createConnector({
        id: walletConnectId,
        name: 'WalletConnect',
        type: 'WALLET_CONNECT',
        chain: 'eip155',
    });

    const metaMaskFeatured = createWallet({ id: WalletId.MetaMask, name: 'MetaMask' });
    const solflareFeatured = createWallet({ id: WalletId.Solflare, name: 'Solflare' });
    const rainbowFeatured = createWallet({
        id: WalletId.Rainbow,
        name: 'Rainbow',
        chains: ['eip155:1', 'eip155:137'],
    });

    const allConnectors = [okxMultiChain, rabbyEvm, backpackSolana, wcConnector];
    const allFeatured = [metaMaskFeatured, solflareFeatured, rainbowFeatured];

    beforeEach(() => {
        mocks.isMobile = false;
        mocks.excludedWallets = [];
        mocks.connectors = allConnectors;
    });

    test('preserves multiChain connectors and all chains when chainNamespace is null', () => {
        const items = buildAppkitWalletList(allConnectors, [], allFeatured, null);

        expect(items).toEqual([
            { kind: 'connector', subtype: 'multiChain', connector: okxMultiChain },
            { kind: 'connector', subtype: 'announced', connector: rabbyEvm },
            { kind: 'connector', subtype: 'injected', connector: backpackSolana },
            { kind: 'wallet', subtype: 'featured', wallet: metaMaskFeatured },
            { kind: 'wallet', subtype: 'featured', wallet: solflareFeatured },
            { kind: 'wallet', subtype: 'featured', wallet: rainbowFeatured },
            { kind: 'connector', subtype: 'walletConnect', connector: wcConnector },
        ]);
    });

    test('unwraps multiChain to the exact eip155 child and filters out solana-only wallets', () => {
        const items = buildAppkitWalletList(allConnectors, [], allFeatured, 'eip155');

        expect(items).toEqual([
            { kind: 'connector', subtype: 'announced', connector: okxEvm },
            { kind: 'connector', subtype: 'announced', connector: rabbyEvm },
            { kind: 'wallet', subtype: 'featured', wallet: metaMaskFeatured },
            { kind: 'wallet', subtype: 'featured', wallet: rainbowFeatured },
            { kind: 'connector', subtype: 'walletConnect', connector: wcConnector },
        ]);
        // Keep the exact child connector reference (AppKit wraps connectors with valtio ref()).
        expect(items[0]?.kind === 'connector' && items[0].connector).toBe(okxEvm);
    });

    test('unwraps multiChain to the exact solana child and filters out evm-only wallets', () => {
        const items = buildAppkitWalletList(allConnectors, [], allFeatured, 'solana');

        expect(items).toEqual([
            { kind: 'connector', subtype: 'injected', connector: okxSolana },
            { kind: 'connector', subtype: 'injected', connector: backpackSolana },
            { kind: 'wallet', subtype: 'featured', wallet: solflareFeatured },
            { kind: 'connector', subtype: 'walletConnect', connector: wcConnector },
        ]);
        expect(items[0]?.kind === 'connector' && items[0].connector).toBe(okxSolana);
    });

    test('drops multiChain connectors that do not have a child for the target namespace', () => {
        const solanaOnlyMultiChain = createConnector({
            id: 'sol-multi',
            name: 'SolMulti',
            type: 'MULTI_CHAIN',
            chain: 'solana',
            connectors: [backpackSolana],
        });
        mocks.connectors = [solanaOnlyMultiChain];

        const items = buildAppkitWalletList([solanaOnlyMultiChain], [], [], 'eip155');

        expect(items).toEqual([]);
    });
});
