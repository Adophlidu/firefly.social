import { Source, WalletProfileCategory } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { parseProfileUrl } from '#/helpers/parseProfileUrl.js';
import { resolveProfileUrl } from '#/helpers/resolveProfileUrl.js';

const WALLET = '0x1111111111111111111111111111111111111111';
const SOLANA = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU';

describe('wallet profile Collections tab URL', () => {
    test('parses /profile/wallet/:address/cards', () => {
        expect(parseProfileUrl(`/profile/wallet/${WALLET}/cards`)).toEqual({
            id: WALLET,
            source: Source.Wallet,
            category: WalletProfileCategory.Cards,
        });
    });

    test('keeps the cards category for EVM wallets and falls back for Solana', () => {
        expect(resolveProfileUrl(Source.Wallet, WALLET, WalletProfileCategory.Cards)).toBe(
            `/profile/wallet/${WALLET}/cards`,
        );
        expect(resolveProfileUrl(Source.Wallet, SOLANA, WalletProfileCategory.Cards)).toBe(
            `/profile/wallet/${SOLANA}/transactions`,
        );
    });
});
