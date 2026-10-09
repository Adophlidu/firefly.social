import { describe, expect, it } from 'vitest';

import type { RecipientItemProps } from '#/components/SendTransactionModal/RecipientItem.js';
import { mergeWalletPickRecipient } from '#/helpers/send/mergeWalletPickRecipient.js';
import type { SelectWalletRow } from '#/helpers/send/buildSelectWalletRows.js';

const SOCIAL: RecipientItemProps = {
    address: '0x0000000000000000000000000000000000000000',
    ens: 'foo.eth',
    ensAddress: '0x1111111111111111111111111111111111111111',
    avatar: 'social-avatar',
    username: 'Foo',
    handle: 'foo',
};

function row(overrides?: Partial<SelectWalletRow>): SelectWalletRow {
    return {
        address: '0x1111111111111111111111111111111111111111',
        isPrimary: false,
        isFirefly: false,
        ...overrides,
    };
}

describe('mergeWalletPickRecipient', () => {
    it('keeps the searched name when it resolved to the chosen wallet', () => {
        const merged = mergeWalletPickRecipient(SOCIAL, row(), true);
        expect(merged.ens).toBe('foo.eth');
        expect(merged.address).toBe('0x1111111111111111111111111111111111111111');
        expect(merged.addressPrimary).toBe(true);
        expect(merged.ensAddress).toBeUndefined();
    });

    it('drops the searched name when it resolved to a different address', () => {
        const merged = mergeWalletPickRecipient(
            SOCIAL,
            row({ address: '0x2222222222222222222222222222222222222222' }),
            true,
        );
        expect(merged.ens).toBeUndefined();
        // The identity falls back to its social name.
        expect(merged.username).toBe('Foo');
    });

    it('prefers the chosen wallet own ENS over the searched name', () => {
        const merged = mergeWalletPickRecipient(SOCIAL, row({ ens: 'wallet.eth', avatar: 'wallet-avatar' }), false);
        expect(merged.ens).toBe('wallet.eth');
        expect(merged.avatar).toBe('wallet-avatar');
        expect(merged.addressPrimary).toBeUndefined();
    });

    it('drops the searched name when the row never resolved it (no ensAddress)', () => {
        const merged = mergeWalletPickRecipient({ ...SOCIAL, ensAddress: undefined }, row(), false);
        expect(merged.ens).toBeUndefined();
    });
});
