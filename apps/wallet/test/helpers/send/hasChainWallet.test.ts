import { NetworkType, Source } from '@dimensiondev/enums';
import type { FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { describe, expect, it } from 'vitest';

import { hasChainWalletProfile } from '#/helpers/send/hasChainWallet.js';

function walletProfile(blockchain: NetworkType): WalletProfile {
    return {
        address: '0x0000000000000000000000000000000000000001',
        blockchain,
        is_connected: false,
        verifiedSources: [],
    };
}

function fireflyWallet(origin: WalletProfile | null): FireflyProfile {
    return {
        identity: { id: '0x1', source: Source.Wallet },
        displayName: 'wallet',
        handle: '',
        __origin__: origin,
    };
}

function fireflySocial(): FireflyProfile {
    return {
        identity: { id: '1', source: Source.Twitter },
        displayName: 'user',
        handle: 'user',
        __origin__: null,
    };
}

describe('hasChainWalletProfile', () => {
    it('sees a wallet of the network among the profiles', () => {
        expect(
            hasChainWalletProfile(
                [fireflySocial(), fireflyWallet(walletProfile(NetworkType.Solana))],
                NetworkType.Solana,
            ),
        ).toBe(true);
    });

    it('misses when the wallet sits on the other network', () => {
        expect(hasChainWalletProfile([fireflyWallet(walletProfile(NetworkType.Ethereum))], NetworkType.Solana)).toBe(
            false,
        );
    });

    it('misses when no wallet profile is present at all', () => {
        expect(hasChainWalletProfile([fireflySocial()], NetworkType.Solana)).toBe(false);
    });
});
