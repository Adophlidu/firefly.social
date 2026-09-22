import { NetworkType } from '@dimensiondev/enums';
import { getEnsNameFromWalletProfile } from '@dimensiondev/web3/resolvers/getEnsNameFromWalletProfile';
import { describe, expect, test, vi } from 'vitest';

import type { WalletProfile } from '#/providers/types/Firefly.js';

function createProfile(overrides: Partial<WalletProfile>): WalletProfile {
    return {
        address: '0x1111111111111111111111111111111111111111',
        blockchain: NetworkType.Ethereum,
        is_connected: false,
        verifiedSources: [],
        ...overrides,
    } as WalletProfile;
}

const identity = (handle: string, isPrimary?: boolean) => ({
    handle,
    id: handle,
    owner_address: '0x1111111111111111111111111111111111111111',
    is_primary: isPrimary,
});

describe('getEnsNameFromWalletProfile — Ethereum priority chain (MX-17416)', () => {
    test('prefers primary_ens over every other source', () => {
        const profile = createProfile({
            primary_ens: 'primary.eth',
            ens: ['other.eth'],
            baseEth: [identity('primary.base.eth', true)],
        });

        expect(getEnsNameFromWalletProfile(profile)).toBe('primary.eth');
    });

    test('falls back to the primary baseEth entry when primary_ens is unset', () => {
        const profile = createProfile({
            primary_ens: null,
            ens: ['other.eth'],
            baseEth: [identity('secondary.base.eth'), identity('primary.base.eth', true)],
        });

        expect(getEnsNameFromWalletProfile(profile)).toBe('primary.base.eth');
    });

    test('falls back to the first ens entry when no baseEth entry is primary', () => {
        const profile = createProfile({
            ens: ['first.eth', 'second.eth'],
            baseEth: [identity('fallback.base.eth')],
        });

        expect(getEnsNameFromWalletProfile(profile)).toBe('first.eth');
    });

    test('falls back to the first baseEth entry when the ens list is empty', () => {
        const profile = createProfile({ ens: [], baseEth: [identity('fallback.base.eth')] });

        expect(getEnsNameFromWalletProfile(profile)).toBe('fallback.base.eth');
    });

    test('returns undefined when the profile carries no name at all', () => {
        expect(getEnsNameFromWalletProfile(createProfile({}))).toBeUndefined();
    });
});

describe('getEnsNameFromWalletProfile — Solana priority chain (MX-17416)', () => {
    test('prefers the primary sns entry', () => {
        const profile = createProfile({
            blockchain: NetworkType.Solana,
            sns: [identity('secondary.sol'), identity('primary.sol', true)],
            seekerId: [identity('primary.skr', true)],
        });

        expect(getEnsNameFromWalletProfile(profile)).toBe('primary.sol');
    });

    test('falls back to the primary seekerId entry when no sns entry is primary', () => {
        const profile = createProfile({
            blockchain: NetworkType.Solana,
            sns: [identity('first.sol')],
            seekerId: [identity('primary.skr', true)],
        });

        expect(getEnsNameFromWalletProfile(profile)).toBe('primary.skr');
    });

    test('falls back to the first sns entry, then to the first seekerId entry', () => {
        expect(
            getEnsNameFromWalletProfile(
                createProfile({
                    blockchain: NetworkType.Solana,
                    sns: [identity('first.sol'), identity('second.sol')],
                    seekerId: [identity('first.skr')],
                }),
            ),
        ).toBe('first.sol');

        expect(
            getEnsNameFromWalletProfile(
                createProfile({
                    blockchain: NetworkType.Solana,
                    sns: [],
                    seekerId: [identity('first.skr')],
                }),
            ),
        ).toBe('first.skr');
    });

    test('returns undefined when neither list carries a handle', () => {
        expect(getEnsNameFromWalletProfile(createProfile({ blockchain: NetworkType.Solana }))).toBeUndefined();
    });
});

describe('getEnsNameFromWalletProfile — unreachable branch', () => {
    test('reports an unknown chain and returns undefined instead of throwing', () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const profile = createProfile({ blockchain: 'bitcoin' as NetworkType, primary_ens: 'ignored.eth' });

        expect(getEnsNameFromWalletProfile(profile)).toBeUndefined();
        expect(consoleError).toHaveBeenCalled();

        consoleError.mockRestore();
    });
});
