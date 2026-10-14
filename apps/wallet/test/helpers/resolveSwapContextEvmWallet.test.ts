import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { checksumAddress } from 'viem';
import { describe, expect, it } from 'vitest';

import {
    resolveSwapContextEvmWallet,
    type SwapContextConnections,
} from '#/helpers/swap/resolveSwapContextEvmWallet.js';

const embeddedAddress = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const metamaskAddress = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

const connections: SwapContextConnections = [
    { accounts: [embeddedAddress], connector: { id: PRIVY_CONNECTOR_ID, name: 'Firefly Wallet' } },
    { accounts: [metamaskAddress], connector: { id: 'io.metamask', name: 'MetaMask' } },
];

const embedded = { evmAddress: embeddedAddress, isPrivyReady: true, isLoading: false };

describe('resolveSwapContextEvmWallet', () => {
    it('returns the external wallet when another one is the active appkit account', () => {
        expect(
            resolveSwapContextEvmWallet({
                activeAppKitEvmAddress: metamaskAddress,
                embedded,
                connections,
            }),
        ).toEqual({
            evmAddress: metamaskAddress,
            evmWalletName: 'MetaMask',
            isPrivyReady: true,
            isLoading: false,
        });
    });

    it('does not wait for Privy when an external wallet is active', () => {
        expect(
            resolveSwapContextEvmWallet({
                activeAppKitEvmAddress: metamaskAddress,
                embedded: { evmAddress: null, isPrivyReady: false, isLoading: true },
                connections,
            }),
        ).toMatchObject({ evmAddress: metamaskAddress, isPrivyReady: true, isLoading: false });
    });

    it('keeps the embedded wallet when it is the active account, whatever the case', () => {
        // appkit reports the checksummed form; the embedded store may hold lowercase.
        expect(
            resolveSwapContextEvmWallet({
                activeAppKitEvmAddress: checksumAddress(embeddedAddress),
                embedded,
                connections,
            }),
        ).toEqual({ ...embedded, evmWalletName: 'Embedded' });
    });

    it('keeps the embedded wallet when no external account is active', () => {
        expect(resolveSwapContextEvmWallet({ activeAppKitEvmAddress: null, embedded, connections })).toEqual({
            ...embedded,
            evmWalletName: 'Embedded',
        });

        const loading = { evmAddress: null, isPrivyReady: false, isLoading: true };
        expect(resolveSwapContextEvmWallet({ embedded: loading, connections: [] })).toEqual({
            ...loading,
            evmWalletName: 'Embedded',
        });
    });

    it('keeps the embedded wallet while Privy is loading and its connector is active', () => {
        const loading = { evmAddress: null, isPrivyReady: false, isLoading: true };
        expect(
            resolveSwapContextEvmWallet({
                activeAppKitEvmAddress: embeddedAddress,
                embedded: loading,
                connections,
            }),
        ).toEqual({ ...loading, evmWalletName: 'Embedded' });
    });

    it('falls back to a generic name when no wagmi connection matches', () => {
        expect(
            resolveSwapContextEvmWallet({
                activeAppKitEvmAddress: metamaskAddress,
                embedded,
                connections: [],
            }),
        ).toMatchObject({ evmAddress: metamaskAddress, evmWalletName: 'External' });
    });
});
