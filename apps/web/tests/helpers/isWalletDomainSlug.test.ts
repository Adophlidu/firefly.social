import { describe, expect, it } from 'vitest';

import { isWalletDomainSlug, normalizeWalletDomainSlug } from '#/helpers/isWalletDomainSlug.js';

describe('isWalletDomainSlug', () => {
    it.each([
        'vitalik.eth',
        'VITALIK.ETH',
        'jesse.base.eth',
        'sub.vitalik.eth',
        'cz.bnb',
        'toly.sol',
        'alice.arb',
        'alice.skr',
        'ö.eth',
        '%C3%B6.eth',
    ])('accepts supported wallet domain slug: %s', (slug) => {
        expect(isWalletDomainSlug(slug)).toBe(true);
    });

    it.each([
        '',
        undefined,
        '0xd8da6bf26964af9d7eed9e03e53415d37aa96045',
        '86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY',
        'vitalik',
        'vitalik.com',
        'alice.bit',
        'alice.crypto',
        'alice.x',
        '.eth',
        '..eth',
        '-bad.eth',
        'bad-.eth',
        'foo/bar.eth',
        'foo?bar.eth',
        'foo.eth:80',
        'foo bar.eth',
    ])('rejects addresses and invalid slugs: %s', (slug) => {
        expect(isWalletDomainSlug(slug)).toBe(false);
    });

    it('normalizes percent-encoded and mixed-case slugs', () => {
        expect(normalizeWalletDomainSlug(' Vitalik.ETH ')).toBe('vitalik.eth');
        expect(normalizeWalletDomainSlug('%C3%B6.ETH')).toBe('ö.eth');
        expect(normalizeWalletDomainSlug('%E0%A4%A.eth')).toBe('%e0%a4%a.eth');
    });
});
