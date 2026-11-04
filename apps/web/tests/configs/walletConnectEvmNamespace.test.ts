import { describe, expect, it } from 'vitest';

import { keepEvmNamespaceFirst } from '#/configs/walletConnectEvmNamespace.js';

function fakeProvider(namespaces: Record<string, unknown>) {
    const listeners = new Map<string, Array<() => void>>();
    return {
        namespaces,
        on(event: string, listener: () => void) {
            listeners.set(event, [...(listeners.get(event) ?? []), listener]);
        },
        emit(event: string) {
            listeners.get(event)?.forEach((listener) => listener());
        },
    };
}

// Multi-chain WalletConnect wallets (e.g. Zerion) can return a session whose
// namespace map lists solana before eip155; UniversalProvider then routes
// chainId-less EIP-1193 requests (wagmi signMessage, wallet_switchEthereumChain)
// to the solana namespace, whose HTTP fallback posts them to the Blockchain-API
// proxy under chainId=solana:... and gets -32601 "Method not found".
describe('keepEvmNamespaceFirst', () => {
    it('moves eip155 to the front of a solana-first namespace map', () => {
        const solana = { chains: ['solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp'] };
        const eip155 = { chains: ['eip155:1'] };
        const provider = fakeProvider({ solana, eip155 });

        keepEvmNamespaceFirst(provider);

        expect(Object.keys(provider.namespaces!)).toEqual(['eip155', 'solana']);
        expect(provider.namespaces!.eip155).toBe(eip155);
        expect(provider.namespaces!.solana).toBe(solana);
    });

    it('keeps a map untouched when eip155 already leads', () => {
        const provider = fakeProvider({ eip155: {}, solana: {} });
        const before = provider.namespaces;

        keepEvmNamespaceFirst(provider);

        expect(provider.namespaces).toBe(before);
    });

    it('leaves solana-only sessions alone', () => {
        const provider = fakeProvider({ solana: {} });

        keepEvmNamespaceFirst(provider);

        expect(Object.keys(provider.namespaces!)).toEqual(['solana']);
    });

    it('re-pins when connect or session_update replaces the map', () => {
        const provider = fakeProvider({ eip155: {} });

        keepEvmNamespaceFirst(provider);

        provider.namespaces = { solana: {}, eip155: {} };
        provider.emit('connect');
        expect(Object.keys(provider.namespaces!)).toEqual(['eip155', 'solana']);

        provider.namespaces = { solana: {}, eip155: {} };
        provider.emit('session_update');
        expect(Object.keys(provider.namespaces!)).toEqual(['eip155', 'solana']);
    });
});
