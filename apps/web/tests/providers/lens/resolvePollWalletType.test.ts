import { WalletSource } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { resolvePrivyEvmAddress } from '#/helpers/getPrivyEvmAddress.js';
import { resolvePollWalletType } from '#/providers/lens/resolvePollWalletType.js';

const PRIVY_ADDRESS = '0x1111111111111111111111111111111111111111';

describe('resolvePollWalletType', () => {
    it('selects the Privy EVM connection instead of the first connected EVM wallet', () => {
        expect(
            resolvePrivyEvmAddress([
                {
                    address: '0x2222222222222222222222222222222222222222',
                    platform: 'eth',
                    source: WalletSource.Wallet,
                },
                {
                    address: PRIVY_ADDRESS,
                    platform: 'eth',
                    source: WalletSource.Privy,
                },
            ]),
        ).toBe(PRIVY_ADDRESS);
    });

    it('prefers the connected wallet when it manages the Lens profile', () => {
        expect(
            resolvePollWalletType({
                currentIsManager: true,
                lensSigner: PRIVY_ADDRESS,
                privyAddress: PRIVY_ADDRESS,
            }),
        ).toBe('current');
    });

    it('falls back to Privy when the connected wallet cannot manage the Lens profile', () => {
        expect(
            resolvePollWalletType({
                currentIsManager: false,
                lensSigner: PRIVY_ADDRESS,
                privyAddress: PRIVY_ADDRESS,
            }),
        ).toBe('privy');
    });

    it('rejects wallets that cannot manage the Lens profile', () => {
        expect(
            resolvePollWalletType({
                currentIsManager: false,
                lensSigner: '0x2222222222222222222222222222222222222222',
                privyAddress: PRIVY_ADDRESS,
            }),
        ).toBeUndefined();
    });
});
