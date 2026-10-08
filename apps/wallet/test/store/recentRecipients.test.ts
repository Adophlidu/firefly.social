import { NetworkType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { mergeRecentRecipient, RECENT_RECIPIENTS_CAP, type RecentRecipient } from '#/store/send/recentRecipients.js';

const alice: RecentRecipient = {
    address: '0x1111111111111111111111111111111111111111',
    networkType: NetworkType.Ethereum,
    label: 'alice',
};
const bob: RecentRecipient = {
    address: '0x2222222222222222222222222222222222222222',
    networkType: NetworkType.Ethereum,
    label: 'bob',
};

describe('mergeRecentRecipient', () => {
    it('prepends the newest entry', () => {
        expect(mergeRecentRecipient([alice], bob)).toEqual([bob, alice]);
    });

    it('moves a repeat send to the top instead of duplicating', () => {
        const [, ...rest] = mergeRecentRecipient([alice, bob], alice);
        expect(rest).toEqual([bob]);
    });

    it('dedupes case-insensitively on EVM addresses and refreshes the label', () => {
        const relabeled = { ...alice, address: `0x${alice.address.slice(2).toUpperCase()}`, label: 'alice.eth' };
        expect(mergeRecentRecipient([alice], relabeled)).toEqual([relabeled]);
    });

    it('keeps the same address on different networks as separate entries', () => {
        const onSolana = { ...alice, networkType: NetworkType.Solana };
        expect(mergeRecentRecipient([alice], onSolana)).toEqual([onSolana, alice]);
    });

    it('caps the list', () => {
        const many = Array.from({ length: RECENT_RECIPIENTS_CAP }, (_, i) => ({
            address: `0x${String(i).padStart(40, '3')}`,
            networkType: NetworkType.Ethereum,
        }));
        const merged = mergeRecentRecipient(many, bob);
        expect(merged).toHaveLength(RECENT_RECIPIENTS_CAP);
        expect(merged[0]).toBe(bob);
        expect(merged[merged.length - 1]).toEqual(many[many.length - 2]);
    });
});
