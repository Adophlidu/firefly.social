import { WalletProfileDataSource } from '@dimensiondev/enums';
import type { FireflyAccountProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { describe, expect, it } from 'vitest';

import { resolveLegacyFireflyWalletUrl } from '#/helpers/resolveLegacyFireflyWalletUrl.js';

function wallet(address: string, dataSource?: WalletProfileDataSource) {
    return { address, dataSource } as WalletProfile;
}

const relatedProfile = {
    account: { uid: '1544180057' } as FireflyAccountProfile,
    walletProfiles: [wallet('0xExternal'), wallet('0xAbCdEf', WalletProfileDataSource.Privy)],
    solanaWalletProfiles: [wallet('SoLPrivy', WalletProfileDataSource.Privy)],
};

describe('resolveLegacyFireflyWalletUrl', () => {
    it('maps the bare wallet URL to the Firefly profile', () => {
        expect(resolveLegacyFireflyWalletUrl('0xabcdef', undefined, relatedProfile)).toBe(
            '/profile/firefly/1544180057',
        );
        expect(resolveLegacyFireflyWalletUrl('SoLPrivy', undefined, relatedProfile)).toBe(
            '/profile/firefly/1544180057',
        );
    });

    it('maps old categories to Trades', () => {
        for (const category of ['trades', 'activities', 'transactions']) {
            expect(resolveLegacyFireflyWalletUrl('0xAbCdEf', category, relatedProfile)).toBe(
                '/profile/firefly/1544180057/trades',
            );
        }
        for (const category of ['predictions', 'prediction', 'bets']) {
            expect(resolveLegacyFireflyWalletUrl('0xAbCdEf', category, relatedProfile)).toBe(
                '/profile/firefly/1544180057/trades/predictions',
            );
        }
        expect(resolveLegacyFireflyWalletUrl('0xAbCdEf', 'perps', relatedProfile)).toBe(
            '/profile/firefly/1544180057/trades/perps',
        );
    });

    it('keeps external wallets and Solana case mismatches on the wallet profile', () => {
        expect(resolveLegacyFireflyWalletUrl('0xExternal', undefined, relatedProfile)).toBeNull();
        expect(resolveLegacyFireflyWalletUrl('solprivy', undefined, relatedProfile)).toBeNull();
    });

    it('needs a Firefly account', () => {
        expect(
            resolveLegacyFireflyWalletUrl('0xAbCdEf', undefined, { ...relatedProfile, account: undefined }),
        ).toBeNull();
    });
});
