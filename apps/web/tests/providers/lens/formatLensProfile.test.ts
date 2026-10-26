import type { Account, AccountMention } from '@lens-protocol/client';
import { describe, expect, it } from 'vitest';

import { formatLensProfileByMention, formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';

describe('formatLensProfileV3', () => {
    it('defaults follow abilities when the API omits account operations', () => {
        const profile = formatLensProfileV3({
            address: '0x123',
            owner: '0x123',
            operations: null,
        } as unknown as Account);

        expect(profile.canFollow).toBe(true);
        expect(profile.canUnfollow).toBe(true);
    });

    it('keeps a custom username namespace and drops the global one', () => {
        const custom = formatLensProfileV3({
            address: '0xbeAA3Cc4ADcc1b0c669965Ba3BAE51B8F604E024',
            owner: '0x123',
            username: {
                localName: 'smol_____0xjavi_3',
                namespace: '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa',
                value: 'smol_universe_test/smol_____0xjavi_3',
            },
        } as unknown as Account);
        expect(custom.handle).toBe('smol_____0xjavi_3');
        expect(custom.namespace).toBe('0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa');

        const global = formatLensProfileV3({
            address: '0xE9Fa97395727e91e3d7f6f3bB420e49509A98dd9',
            owner: '0x123',
            username: {
                localName: '0xjavi',
                namespace: '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615',
                value: 'lens/0xjavi',
            },
        } as unknown as Account);
        expect(global.handle).toBe('0xjavi');
        expect(global.namespace).toBeUndefined();
    });

    it('falls back to the address as handle when the account has no username', () => {
        const profile = formatLensProfileV3({
            address: '0xbeAA3Cc4ADcc1b0c669965Ba3BAE51B8F604E024',
            owner: '0x123',
            username: null,
            metadata: { name: 'smol javi' },
        } as unknown as Account);

        expect(profile.handle).toBe('0xbeAA3Cc4ADcc1b0c669965Ba3BAE51B8F604E024');
        expect(profile.displayName).toBe('smol javi');
    });
});

describe('formatLensProfileByMention', () => {
    it('keeps global mentions as before', () => {
        const profile = formatLensProfileByMention({
            account: '0xE9Fa97395727e91e3d7f6f3bB420e49509A98dd9',
            namespace: '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615',
            replace: { from: '@lens/0xjavi', to: '@lens/0xjavi' },
        } as unknown as AccountMention);

        expect(profile.handle).toBe('lens/0xjavi');
        expect(profile.namespace).toBeUndefined();
    });

    it('reduces a custom-namespace mention to its local name and keeps the namespace', () => {
        const profile = formatLensProfileByMention({
            account: '0xbeAA3Cc4ADcc1b0c669965Ba3BAE51B8F604E024',
            namespace: '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa',
            replace: {
                from: '@0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa/0xbeAA3Cc4ADcc1b0c669965Ba3BAE51B8F604E024',
                to: '@smol_universe_test/smol_____0xjavi_3',
            },
        } as unknown as AccountMention);

        expect(profile.handle).toBe('smol_____0xjavi_3');
        expect(profile.fullHandle).toBe('smol_universe_test/smol_____0xjavi_3');
        expect(profile.namespace).toBe('0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa');
    });
});
