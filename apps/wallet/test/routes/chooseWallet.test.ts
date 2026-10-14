import type { Connector } from '@reown/appkit-controllers';
import { describe, expect, it } from 'vitest';

import { findEvmWalletConnector, installedWalletIds, waitForNewAccount } from '#/helpers/chooseWallet.js';

function connector(overrides: Partial<Connector> & Pick<Connector, 'id'>): Connector {
    return { type: 'ANNOUNCED', name: overrides.id, chain: 'eip155', ...overrides };
}

const metamask = connector({ id: 'io.metamask', name: 'MetaMask' });
const phantomSolana = connector({ id: 'Phantom', name: 'Phantom', chain: 'solana', type: 'INJECTED' });
const phantomSolanaByUuid = connector({ id: 'c3a2b480-e6f6-11ec-b939-0242ac120002', name: 'Phantom', chain: 'solana' });

describe('findEvmWalletConnector', () => {
    it('matches an MIPD connector whose id is the rdns', () => {
        expect(findEvmWalletConnector([metamask], 'io.metamask')).toBe(metamask);
    });

    it('matches a connector announced through info.rdns', () => {
        const announced = connector({ id: 'bwik2-3', name: 'MetaMask', info: { rdns: 'io.metamask' } });
        expect(findEvmWalletConnector([announced], 'io.metamask')).toBe(announced);
    });

    it('ignores non-eip155 connectors with the same id', () => {
        const solanaPhantom = connector({ id: 'io.metamask', name: 'MetaMask', chain: 'solana' });
        expect(findEvmWalletConnector([solanaPhantom], 'io.metamask')).toBeNull();
    });

    it('returns null when the extension is not installed', () => {
        expect(findEvmWalletConnector([metamask], 'io.rabby')).toBeNull();
        expect(findEvmWalletConnector([], 'io.metamask')).toBeNull();
    });
});

describe('installedWalletIds', () => {
    it('adds the rdns of every eip155 connector, info.rdns preferred', () => {
        const announced = connector({ id: 'bwik2-3', name: 'MetaMask', info: { rdns: 'io.metamask' } });
        expect(installedWalletIds([metamask, announced])).toEqual(new Set(['io.metamask']));
    });

    it('marks Phantom installed from its solana connector however registered', () => {
        expect(installedWalletIds([phantomSolana])).toContain('app.phantom');
        expect(installedWalletIds([phantomSolanaByUuid])).toContain('app.phantom');
    });

    it('does not mark unregistered wallets installed', () => {
        expect(installedWalletIds([metamask, phantomSolana])).not.toContain('io.rabby');
        expect(installedWalletIds([])).toEqual(new Set());
    });
});

describe('waitForNewAccount', () => {
    it('resolves true once a new address arrives', async () => {
        let addresses = ['SoL1'];
        const result = waitForNewAccount(
            new Set(['SoL1']),
            1000,
            () => true,
            () => addresses,
        );
        setTimeout(() => (addresses = ['SoL1', 'SoL2']), 50);
        await expect(result).resolves.toBe(true);
    });

    it('resolves false when nothing lands before the timeout', async () => {
        await expect(
            waitForNewAccount(
                new Set(['SoL1']),
                200,
                () => true,
                () => ['SoL1'],
            ),
        ).resolves.toBe(false);
    });

    it('stops when the page is gone', async () => {
        await expect(
            waitForNewAccount(
                new Set(['SoL1']),
                1000,
                () => false,
                () => {
                    throw new Error('must not poll after unmount');
                },
            ),
        ).resolves.toBe(false);
    });
});
