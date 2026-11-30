import { NetworkType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    hasPrivyWallets,
    resolvePrivyWalletsFromCreated,
    resolvePrivyWalletsFromUser,
} from '#/helpers/resolvePrivyWallets.js';
import type { PrivyLinkedAccount, PrivyWalletResponse } from '#/providers/types/Firefly.js';

const EVM = '0x9B30000000000000000000000000000000000001';
const SOLANA = 'A4Vemj1111111111111111111111111111111111111';

function wallet(chain_type: 'ethereum' | 'solana', address: string, connector_type = 'embedded'): PrivyLinkedAccount {
    return { type: 'wallet', connector_type, chain_type, address };
}

describe('resolvePrivyWalletsFromUser', () => {
    test('reads the embedded EVM and Solana wallets', () => {
        expect(
            resolvePrivyWalletsFromUser({
                linked_accounts: [{ type: 'custom_auth' }, wallet('ethereum', EVM), wallet('solana', SOLANA)],
            }),
        ).toEqual({ evm: EVM, solana: SOLANA });
    });

    test('ignores wallets the user linked from outside Privy', () => {
        expect(
            resolvePrivyWalletsFromUser({
                linked_accounts: [wallet('ethereum', '0xexternal', 'injected'), wallet('ethereum', EVM)],
            }),
        ).toEqual({ evm: EVM, solana: null });
    });

    test('is empty for a missing user or one without wallets', () => {
        expect(resolvePrivyWalletsFromUser(null)).toEqual({ evm: null, solana: null });
        expect(resolvePrivyWalletsFromUser({ linked_accounts: [{ type: 'custom_auth' }] })).toEqual({
            evm: null,
            solana: null,
        });
    });
});

describe('resolvePrivyWalletsFromCreated', () => {
    test('reads the wallets the creation returns', () => {
        const created = {
            accountId: 'a',
            userId: 'u',
            createAt: 0,
            wallets: [
                { publicAddress: EVM, chain: NetworkType.Ethereum, verified_at: 0 },
                { publicAddress: SOLANA, chain: NetworkType.Solana, verified_at: 0 },
            ],
        } as PrivyWalletResponse['data'];
        expect(resolvePrivyWalletsFromCreated(created)).toEqual({ evm: EVM, solana: SOLANA });
    });

    test('is empty when the creation returns nothing', () => {
        expect(resolvePrivyWalletsFromCreated(null)).toEqual({ evm: null, solana: null });
    });
});

describe('hasPrivyWallets', () => {
    test('needs both chains', () => {
        expect(hasPrivyWallets({ evm: EVM, solana: SOLANA })).toBe(true);
        expect(hasPrivyWallets({ evm: EVM, solana: null })).toBe(false);
        expect(hasPrivyWallets({ evm: null, solana: SOLANA })).toBe(false);
        expect(hasPrivyWallets(undefined)).toBe(false);
    });
});
