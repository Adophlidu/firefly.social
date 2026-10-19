import { describe, expect, it } from 'vitest';

import { parseWalletCardPayload, parseWalletProfileInfo, shortAddress, toNetWorth } from '#/walletCardData.js';

const SITE = 'https://firefly.social';
const EVM = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
const SOL = '7EYnhQoR9YM3N7UoaKRoA44Uy8JeaZV3qyouov87awMs';

describe('parseWalletCardPayload', () => {
    it('accepts EVM and Solana addresses', () => {
        expect(parseWalletCardPayload({ address: EVM })).toEqual({ address: EVM, kind: 'evm' });
        expect(parseWalletCardPayload({ address: SOL })).toEqual({ address: SOL, kind: 'solana' });
    });

    it('rejects ENS names, junk, and non-strings', () => {
        expect(parseWalletCardPayload({ address: 'vitalik.eth' })).toBeNull();
        expect(parseWalletCardPayload({ address: '0xdead' })).toBeNull();
        expect(parseWalletCardPayload({ address: 123 })).toBeNull();
        expect(parseWalletCardPayload({})).toBeNull();
    });
});

describe('shortAddress', () => {
    it('shortens EVM and Solana, passes anything else through', () => {
        expect(shortAddress(EVM)).toBe('0xd8dA…6045');
        expect(shortAddress(SOL)).toBe('7EYn…awMs');
        expect(shortAddress('vitalik.eth')).toBe('vitalik.eth');
    });
});

describe('toNetWorth', () => {
    it('reads total_assets.usd_value, wrapped or bare, positive only', () => {
        expect(toNetWorth({ total_assets: { usd_value: 913912.32 } })).toBe(913912.32);
        expect(toNetWorth({ data: { total_assets: { usd_value: '42' } } })).toBe(42);
        expect(toNetWorth({ total_assets: { usd_value: 0 } })).toBeUndefined();
        expect(toNetWorth(null)).toBeUndefined();
    });
});

describe('parseWalletProfileInfo', () => {
    it('maps profileinfo onto the compact card shape', () => {
        const raw = {
            data: {
                account: { displayName: 'vitalik.eth', avatar: 'https://img/v.jpg', uid: '2495874052' },
                walletProfiles: [{ address: EVM.toLowerCase(), ens: ['vitalik.eth'], primary_ens: 'vitalik.eth' }],
                farcasterProfiles: [{ username: 'vitalik.eth', avatar: { url: 'https://img/fc.png' } }],
                twitterProfiles: [{ screen_name: 'VitalikButerin' }],
                lensProfilesV3: [{ fullHandle: 'lens/stani' }],
                bskyProfiles: [],
                solanaWalletProfiles: [],
            },
        };
        expect(parseWalletProfileInfo(raw, EVM, SITE)).toEqual({
            name: 'vitalik.eth',
            avatar: 'https://img/v.jpg',
            address: '0xd8dA…6045',
            connections: ['twitter', 'farcaster', 'lens'],
            href: `https://firefly.social/profile/wallet/${EVM}`,
        });
    });

    it('falls back to primary_ens then a short address, and reports no connections', () => {
        const noName = parseWalletProfileInfo(
            { data: { walletProfiles: [{ address: EVM, ens: [], primary_ens: '' }] } },
            EVM,
            SITE,
        )!;
        expect(noName.name).toBe('0xd8dA…6045');
        expect(noName.connections).toEqual([]);
        expect(noName.avatar).toBeUndefined();
    });

    it('returns null for a non-object body', () => {
        expect(parseWalletProfileInfo({ data: null }, EVM, SITE)).toBeNull();
    });
});
