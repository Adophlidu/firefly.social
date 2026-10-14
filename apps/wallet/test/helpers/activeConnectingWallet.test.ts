import type { Connection } from '@reown/appkit/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    isEmbeddedWalletActive,
    isUserConnectionChangeInFlight,
    pickConnectionToRestore,
    readActiveConnectingWallet,
    runAsUserConnectionChange,
    writeActiveConnectingWallet,
} from '#/helpers/activeConnectingWallet.js';

const VITALIK = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
const SOLANA = 'Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS';

function createStorage(): Storage {
    const map = new Map<string, string>();
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
        removeItem: (key: string) => void map.delete(key),
        clear: () => map.clear(),
        key: (index: number) => [...map.keys()][index] ?? null,
        get length() {
            return map.size;
        },
    };
}

function stubWindow() {
    vi.stubGlobal('window', { localStorage: createStorage() });
}

// The node environment has no real window; drop whatever a test stubbed.
afterEach(() => {
    vi.unstubAllGlobals();
});

function makeConnection(connectorId: string, addresses: string[]): Connection {
    return {
        connectorId,
        accounts: addresses.map((address) => ({ address })),
    };
}

describe('readActiveConnectingWallet / writeActiveConnectingWallet', () => {
    it('round-trips an entry', () => {
        stubWindow();
        writeActiveConnectingWallet('eip155', { connectorId: 'io.metamask', address: VITALIK });
        expect(readActiveConnectingWallet('eip155')).toEqual({ connectorId: 'io.metamask', address: VITALIK });
    });

    it('keeps the namespaces apart', () => {
        stubWindow();
        writeActiveConnectingWallet('eip155', { connectorId: 'io.metamask', address: VITALIK });
        writeActiveConnectingWallet('solana', { connectorId: 'app.phantom', address: SOLANA });
        expect(readActiveConnectingWallet('solana')).toEqual({ connectorId: 'app.phantom', address: SOLANA });
        expect(readActiveConnectingWallet('eip155')).toEqual({ connectorId: 'io.metamask', address: VITALIK });
    });

    it('returns null for a missing entry', () => {
        stubWindow();
        expect(readActiveConnectingWallet('eip155')).toBeNull();
    });

    it('returns null for a corrupted entry', () => {
        stubWindow();
        window.localStorage.setItem('firefly-wallet:active-connection:eip155', '{not json');
        expect(readActiveConnectingWallet('eip155')).toBeNull();
        window.localStorage.setItem('firefly-wallet:active-connection:eip155', JSON.stringify({ connectorId: 1 }));
        expect(readActiveConnectingWallet('eip155')).toBeNull();
    });

    it('is a no-op without window (SSR)', () => {
        // No window stubbed: the node test environment has none.
        expect(readActiveConnectingWallet('eip155')).toBeNull();
        expect(() =>
            writeActiveConnectingWallet('eip155', { connectorId: 'io.metamask', address: VITALIK }),
        ).not.toThrow();
    });
});

describe('runAsUserConnectionChange / isUserConnectionChangeInFlight', () => {
    it('is set only while the change is in flight', async () => {
        expect(isUserConnectionChangeInFlight()).toBe(false);

        let seenInside = false;
        await runAsUserConnectionChange(async () => {
            seenInside = isUserConnectionChangeInFlight();
        });

        expect(seenInside).toBe(true);
        expect(isUserConnectionChangeInFlight()).toBe(false);
    });

    it('stays set until every overlapping change has landed', async () => {
        let finishFirst = () => {};
        const first = runAsUserConnectionChange(
            () =>
                new Promise<void>((resolve) => {
                    finishFirst = resolve;
                }),
        );
        let finishSecond = () => {};
        const second = runAsUserConnectionChange(
            () =>
                new Promise<void>((resolve) => {
                    finishSecond = resolve;
                }),
        );

        finishFirst();
        await first;
        expect(isUserConnectionChangeInFlight()).toBe(true);

        finishSecond();
        await second;
        expect(isUserConnectionChangeInFlight()).toBe(false);
    });

    it('clears when the change fails', async () => {
        await expect(
            runAsUserConnectionChange(async () => {
                throw new Error('rejected by wallet');
            }),
        ).rejects.toThrow('rejected by wallet');

        expect(isUserConnectionChangeInFlight()).toBe(false);
    });
});

describe('pickConnectionToRestore', () => {
    it('returns the connection matching connector and address', () => {
        const metamask = makeConnection('io.metamask', [VITALIK]);
        const privy = makeConnection('firefly-embedded', ['0x0000000000000000000000000000000000000001']);
        expect(pickConnectionToRestore({ connectorId: 'io.metamask', address: VITALIK }, [privy, metamask])).toBe(
            metamask,
        );
    });

    it('matches any account of the connection', () => {
        const metamask = makeConnection('io.metamask', ['0x0000000000000000000000000000000000000001', VITALIK]);
        expect(pickConnectionToRestore({ connectorId: 'io.metamask', address: VITALIK }, [metamask])).toBe(metamask);
    });

    it('matches an EVM address regardless of case', () => {
        const metamask = makeConnection('io.metamask', [VITALIK]);
        expect(
            pickConnectionToRestore({ connectorId: 'io.metamask', address: VITALIK.toLowerCase() }, [metamask]),
        ).toBe(metamask);
    });

    it('matches a Solana address', () => {
        const phantom = makeConnection('app.phantom', [SOLANA]);
        expect(pickConnectionToRestore({ connectorId: 'app.phantom', address: SOLANA }, [phantom])).toBe(phantom);
    });

    it('returns null when the connector differs', () => {
        const metamask = makeConnection('io.metamask', [VITALIK]);
        expect(pickConnectionToRestore({ connectorId: 'io.rabby', address: VITALIK }, [metamask])).toBeNull();
    });

    it('returns null when no account matches (stale key)', () => {
        const metamask = makeConnection('io.metamask', ['0x0000000000000000000000000000000000000001']);
        expect(pickConnectionToRestore({ connectorId: 'io.metamask', address: VITALIK }, [metamask])).toBeNull();
        expect(pickConnectionToRestore({ connectorId: 'io.metamask', address: VITALIK }, [])).toBeNull();
    });
});

describe('isEmbeddedWalletActive', () => {
    const embedded = makeConnection('firefly-backend-wallet', [VITALIK]);
    const metamask = makeConnection('io.metamask', ['0x0000000000000000000000000000000000000001']);

    it('is true when an embedded account is the active one', () => {
        expect(isEmbeddedWalletActive(VITALIK, [embedded, metamask])).toBe(true);
    });

    it('is false when another wallet is active (a deliberate move to respect)', () => {
        expect(isEmbeddedWalletActive('0x0000000000000000000000000000000000000001', [embedded, metamask])).toBe(false);
    });

    it('is false without an active account or embedded connection', () => {
        expect(isEmbeddedWalletActive(undefined, [embedded])).toBe(false);
        expect(isEmbeddedWalletActive(VITALIK, [metamask])).toBe(false);
        expect(isEmbeddedWalletActive(VITALIK, [])).toBe(false);
    });
});
