import { NetworkType, RelatedWalletSource, WalletProfileDataSource } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';
import type { Address } from 'viem';

import { buildSelectWalletRows } from '#/helpers/send/buildSelectWalletRows.js';
import type { WalletProfile } from '#/providers/types/Firefly.js';

function wallet(overrides: Partial<WalletProfile> & { address: Address }): WalletProfile {
    return {
        blockchain: NetworkType.Ethereum,
        is_connected: false,
        verifiedSources: [],
        ...overrides,
    };
}

function fireflyVerified(overrides: Partial<WalletProfile> & { address: Address }): WalletProfile {
    return wallet({
        verifiedSources: [{ source: RelatedWalletSource.firefly, provider: 'firefly', verifiedText: '' }],
        ...overrides,
    });
}

describe('buildSelectWalletRows', () => {
    it('orders rows Primary > Firefly wallet > ENS > connected > rest (FW-8185)', () => {
        const rows = buildSelectWalletRows([
            wallet({ address: '0x1' as Address, ens: ['plain.eth'] }),
            wallet({ address: '0x2' as Address, is_connected: true }),
            fireflyVerified({ address: '0x3' as Address }),
            wallet({ address: '0x4' as Address, isDefault: true }),
            wallet({ address: '0x5' as Address, primary_ens: 'named.eth' }),
            wallet({ address: '0x6' as Address }),
        ]);
        expect(rows.map((row) => row.address)).toEqual(['0x4', '0x3', '0x1', '0x5', '0x2', '0x6'] as Address[]);
    });

    it('drops blocked and hacked wallets', () => {
        const rows = buildSelectWalletRows([
            wallet({ address: '0x1' as Address, blocked: true }),
            wallet({ address: '0x2' as Address, hacked: true }),
            wallet({ address: '0x3' as Address }),
        ]);
        expect(rows.map((row) => row.address)).toEqual(['0x3'] as Address[]);
    });

    it('maps flags, ENS name and the ENS stamp avatar', () => {
        const rows = buildSelectWalletRows([
            fireflyVerified({
                address: '0x4a11' as Address,
                isDefault: true,
                primary_ens: '0xleozhai.eth',
            }),
            wallet({ address: '0xf892' as Address, dataSource: WalletProfileDataSource.Privy }),
        ]);
        expect(rows[0]).toMatchObject({
            address: '0x4a11',
            ens: '0xleozhai.eth',
            isPrimary: true,
            isFirefly: true,
        });
        expect(rows[0].avatar).toContain(encodeURIComponent('0xleozhai.eth'));
        expect(rows[1]).toMatchObject({ isPrimary: false, isFirefly: true });
        expect(rows[1].ens).toBeUndefined();
        expect(rows[1].avatar).toBeUndefined();
    });
});
