import { describe, expect, it } from 'vitest';

import { isEnsSubdomain, isValidDomainEthereum, isValidWalletDomain } from '#/utils/isValidDomain.js';

const LABEL_HASH = `[${'a'.repeat(64)}]`;

describe('isValidDomainEthereum', () => {
    it.each(['vitalik.eth', 'VITALIK.ETH', 'sub.vitalik.eth', 'foo.bnb', 'foo.arb', 'my-name.eth'])(
        'accepts %s',
        (domain) => {
            expect(isValidDomainEthereum(domain)).toBe(true);
        },
    );

    it('accepts unicode names through punycode', () => {
        expect(isValidDomainEthereum('ö.eth')).toBe(true);
    });

    it.each([undefined, '', 'vitalik.com', 'eth', '.eth', '-name.eth', 'bad_name.eth'])('rejects %j', (domain) => {
        expect(isValidDomainEthereum(domain)).toBe(false);
    });

    it('accepts an ENS subdomain with an unknown label hash', () => {
        expect(isValidDomainEthereum(`${LABEL_HASH}.vitalik.eth`)).toBe(true);
    });
});

describe('isEnsSubdomain', () => {
    it('requires a 64-character label hash on a .eth name', () => {
        expect(isEnsSubdomain(`${LABEL_HASH}.vitalik.eth`)).toBe(true);
        expect(isEnsSubdomain(`${LABEL_HASH}.vitalik.bnb`)).toBe(false);
        expect(isEnsSubdomain('[abc].vitalik.eth')).toBe(false);
        expect(isEnsSubdomain('')).toBe(false);
    });
});

describe('isValidWalletDomain', () => {
    it.each(['vitalik.eth', 'jesse.base.eth', 'cz.bnb', 'alice.arb', 'toly.sol', 'alice.skr', 'ö.eth'])(
        'accepts %s',
        (domain) => {
            expect(isValidWalletDomain(domain)).toBe(true);
        },
    );

    it.each([undefined, '', 'vitalik.com', 'alice.bit', 'alice.x', '.sol', '-bad.sol', 'foo/bar.eth'])(
        'rejects %j',
        (domain) => {
            expect(isValidWalletDomain(domain)).toBe(false);
        },
    );

    it('keeps isValidDomainEthereum scoped to EVM domains', () => {
        expect(isValidDomainEthereum('toly.sol')).toBe(false);
        expect(isValidDomainEthereum('alice.skr')).toBe(false);
    });
});
