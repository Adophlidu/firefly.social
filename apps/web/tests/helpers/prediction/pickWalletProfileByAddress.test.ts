import { pickWalletProfileByAddress } from '@dimensiondev/web3/resolvers/pickWalletProfileByAddress';
import { describe, expect, it } from 'vitest';

const ADDRESS = `0x${'ab'.repeat(20)}`;

describe('pickWalletProfileByAddress', () => {
    it('returns null when there are no entries', () => {
        expect(pickWalletProfileByAddress(undefined, ADDRESS)).toBeNull();
        expect(pickWalletProfileByAddress(null, ADDRESS)).toBeNull();
        expect(pickWalletProfileByAddress([], ADDRESS)).toBeNull();
    });

    it('matches the keyed address case-insensitively', () => {
        const profile = { id: 'profile-1' };
        const entries = [{ [ADDRESS.toUpperCase().replace('0X', '0x')]: profile }];
        expect(pickWalletProfileByAddress(entries, ADDRESS.toLowerCase())).toBe(profile);
    });

    it('returns null when no key matches the address', () => {
        const entries = [{ [`0x${'cd'.repeat(20)}`]: { id: 'profile-1' } }];
        expect(pickWalletProfileByAddress(entries, ADDRESS)).toBeNull();
    });
});
