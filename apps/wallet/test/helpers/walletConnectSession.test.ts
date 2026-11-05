import { describe, expect, it } from 'vitest';

import {
    freezeRequestedChains,
    isSyncConnectionsAdapter,
    keepEvmNamespaceFirst,
    needsEvmRegistration,
    walletConnectWagmiConnectorId,
} from '#/helpers/walletConnectSession.js';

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

// The connector rewrites its requestedChains with appkit's mainnets-only offer
// after every pairing; wagmi's config also lists testnets for the embedded
// wallet, so the staleness check would discard the live session on the next
// connect. The freeze keeps the stored list covering every wagmi chain.
describe('freezeRequestedChains', () => {
    function bookkeepingConnector() {
        const stored: number[][] = [];
        return {
            stored,
            connector: {
                setRequestedChainsIds(chains: number[]) {
                    stored.push(chains);
                    return Promise.resolve();
                },
            },
        };
    }

    it('stores every wagmi chain once and neutralizes later rewrites', async () => {
        const { stored, connector } = bookkeepingConnector();
        const chains = [1, 8453, 84532];

        await freezeRequestedChains(connector, chains);
        void connector.setRequestedChainsIds?.([1]);
        await freezeRequestedChains(connector, chains);

        expect(stored).toEqual([chains]);
    });

    it('ignores connectors without the bookkeeping hook', async () => {
        await expect(freezeRequestedChains({ id: 'walletConnect' }, [1])).resolves.toBeUndefined();
    });
});

describe('needsEvmRegistration', () => {
    const zeronSession = {
        namespaces: {
            solana: { accounts: ['solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp:DwUhKtn7'] },
            eip155: { accounts: ['eip155:1:0x0000000000000000000000000000000000000001'] },
        },
    };

    it('wants registration while wagmi does not know the walletConnect connection', () => {
        expect(needsEvmRegistration(zeronSession, ['custom-privy'])).toBe(true);
    });

    it('is satisfied once wagmi has the walletConnect connection', () => {
        expect(needsEvmRegistration(zeronSession, ['custom-privy', walletConnectWagmiConnectorId])).toBe(false);
    });

    it('ignores solana-only sessions', () => {
        const session = { namespaces: { solana: { accounts: ['solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp:DwUh'] } } };
        expect(needsEvmRegistration(session, [])).toBe(false);
    });

    it('ignores a missing session', () => {
        expect(needsEvmRegistration(undefined, [])).toBe(false);
    });
});

describe('isSyncConnectionsAdapter', () => {
    it('accepts an adapter implementing the sync contract', () => {
        expect(isSyncConnectionsAdapter({ syncConnections: () => undefined })).toBe(true);
    });

    it('rejects the narrow stored shape and non-objects', () => {
        expect(isSyncConnectionsAdapter({ accountState: {} })).toBe(false);
        expect(isSyncConnectionsAdapter(undefined)).toBe(false);
    });
});
