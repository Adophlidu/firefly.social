import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { describe, expect, it } from 'vitest';
import type { Connection } from 'wagmi';

import {
    resolveSwapEvmSigningWallet,
    resolveSwapSolanaSigningWallet,
} from '../../src/helpers/swap/resolveSwapSigningWallet.js';
import type { AppKitSolanaWallet } from '../../src/hooks/useAppKitSolanaWallets.js';

const embeddedEvmAddress = '0x1111111111111111111111111111111111111111';
const externalEvmAddress = '0x2222222222222222222222222222222222222222';

// base58-decodable 32-byte addresses (not real keys).
const embeddedSolanaAddress = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';
const externalSolanaAddress = '4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T';

function evmConnection(addresses: string[], connectorId: string): Connection {
    return {
        accounts: addresses,
        connector: { id: connectorId },
    } as unknown as Connection;
}

function solanaWallet(address: string, connectorId: string): AppKitSolanaWallet {
    return {
        address,
        name: connectorId,
        connected: true,
        connection: { connectorId },
    } as unknown as AppKitSolanaWallet;
}

describe('resolveSwapEvmSigningWallet', () => {
    it('prefers the embedded wallet among address matches', () => {
        const connections = [
            evmConnection([embeddedEvmAddress], 'metaMask'),
            evmConnection([embeddedEvmAddress], PRIVY_CONNECTOR_ID),
        ];

        expect(
            resolveSwapEvmSigningWallet(connections, embeddedEvmAddress, { preferEmbedded: true })?.connector.id,
        ).toBe(PRIVY_CONNECTOR_ID);
    });

    it('resolves the external connector when the payer is an external wallet', () => {
        const connections = [
            evmConnection([embeddedEvmAddress], PRIVY_CONNECTOR_ID),
            evmConnection([externalEvmAddress], 'metaMask'),
        ];

        // Even with preferEmbedded the embedded wallet never signs for a foreign payer.
        expect(
            resolveSwapEvmSigningWallet(connections, externalEvmAddress, { preferEmbedded: true })?.connector.id,
        ).toBe('metaMask');
    });

    it('returns null when no connection holds the payer address', () => {
        expect(
            resolveSwapEvmSigningWallet([evmConnection([embeddedEvmAddress], PRIVY_CONNECTOR_ID)], externalEvmAddress),
        ).toBeNull();
    });
});

describe('resolveSwapSolanaSigningWallet', () => {
    it('prefers the embedded wallet among address matches', () => {
        const wallets = [
            solanaWallet(embeddedSolanaAddress, 'phantom'),
            solanaWallet(embeddedSolanaAddress, PRIVY_CONNECTOR_ID),
        ];

        const resolved = resolveSwapSolanaSigningWallet(embeddedSolanaAddress, wallets, { preferEmbedded: true });
        expect(resolved?.type).toBe('privy');
        expect(resolved?.wallet.connection.connectorId).toBe(PRIVY_CONNECTOR_ID);
    });

    it('resolves the external wallet when the payer is an external Solana wallet', () => {
        const wallets = [
            solanaWallet(embeddedSolanaAddress, PRIVY_CONNECTOR_ID),
            solanaWallet(externalSolanaAddress, 'phantom'),
        ];

        // The embedded wallet must never be picked to sign a quote built for a
        // foreign payer: the backend relay rejects it and the signature cannot
        // verify against the fee payer.
        const resolved = resolveSwapSolanaSigningWallet(externalSolanaAddress, wallets, { preferEmbedded: true });
        expect(resolved?.type).toBe('appkit');
        expect(resolved?.wallet.connection.connectorId).toBe('phantom');
    });

    it('returns null when no wallet holds the payer address', () => {
        const wallets = [solanaWallet(embeddedSolanaAddress, PRIVY_CONNECTOR_ID)];

        expect(resolveSwapSolanaSigningWallet(externalSolanaAddress, wallets, { preferEmbedded: true })).toBeNull();
        expect(resolveSwapSolanaSigningWallet(externalSolanaAddress, wallets)).toBeNull();
    });
});
