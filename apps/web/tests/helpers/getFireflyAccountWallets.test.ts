import { WalletProfileDataSource } from '@dimensiondev/enums';
import type { WalletProfile } from '@dimensiondev/types/firefly';
import { describe, expect, it } from 'vitest';

import { getFireflyAccountWallets } from '#/helpers/getFireflyAccountWallets.js';

function wallet(address: string, dataSource?: WalletProfileDataSource) {
    return { address, dataSource } as WalletProfile;
}

describe('getFireflyAccountWallets', () => {
    it('picks the Privy wallet of each network', () => {
        expect(
            getFireflyAccountWallets({
                walletProfiles: [wallet('0xexternal'), wallet('0xprivy', WalletProfileDataSource.Privy)],
                solanaWalletProfiles: [wallet('SoLprivy', WalletProfileDataSource.Privy)],
            }),
        ).toEqual({ evmAddress: '0xprivy', solanaAddress: 'SoLprivy' });
    });

    it('ignores legacy Particle wallets and external wallets', () => {
        expect(
            getFireflyAccountWallets({
                walletProfiles: [wallet('0xparticle', WalletProfileDataSource.Particle), wallet('0xexternal')],
                solanaWalletProfiles: [],
            }),
        ).toEqual({ evmAddress: null, solanaAddress: null });
    });
});
