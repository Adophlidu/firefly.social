import { robinhood } from '@dimensiondev/web3/chains';
import { mainnet } from 'viem/chains';
import { describe, expect, it } from 'vitest';

import { decodeRobinhoodTokenNames } from '../../src/helpers/decodeRobinhoodTokenNames.js';
import {
    type TransactionHistoryItem,
    TransactionHistoryCategory,
    type TransactionHistoryToken,
    TransactionState,
} from '../../src/providers/types/Firefly.js';

function createToken(name: string): TransactionHistoryToken {
    return {
        address: '0x0000000000000000000000000000000000000001',
        symbol: 'SPY',
        name,
        logo: null,
        decimal: 18,
        price: '1',
    };
}

function createItem(overrides: Partial<TransactionHistoryItem> = {}): TransactionHistoryItem {
    return {
        chain_id: robinhood.id,
        hash: '0xhash',
        block_number: 1,
        tx_status: TransactionState.Success,
        project_logo: '',
        project_name: '',
        timestamp: '1',
        to_address: '',
        from_address: '',
        token_sends: [],
        token_receives: [],
        category: TransactionHistoryCategory.ContractInteraction,
        ...overrides,
    };
}

function createAction(name: string) {
    return { token: createToken(name), amount: '1', user_address: '', recipient: '', sender: '' };
}

describe('decodeRobinhoodTokenNames', () => {
    it('decodes escaped names across sends, receives and approvals', () => {
        const decoded = decodeRobinhoodTokenNames(
            createItem({
                token_sends: [createAction('SPDR S&amp;P 500 ETF Trust &bull; Robinhood Token')],
                token_receives: [createAction('Alphabet Class A &#38; Co')],
                token_approve: { token: createToken('Rand &#x26; Sons'), amount: '1', spender_address: '' },
            }),
        );

        // `&bull;` is outside the supported set and stays as written.
        expect(decoded.token_sends[0].token.name).toBe('SPDR S&P 500 ETF Trust &bull; Robinhood Token');
        expect(decoded.token_receives[0].token.name).toBe('Alphabet Class A & Co');
        expect(decoded.token_approve?.token.name).toBe('Rand & Sons');
    });

    it('decodes in a single pass so a double-escaped entity keeps its literal form', () => {
        const decoded = decodeRobinhoodTokenNames(createItem({ token_sends: [createAction('A &amp;lt; B')] }));

        expect(decoded.token_sends[0].token.name).toBe('A &lt; B');
    });

    it('leaves other chains untouched, since only Robinhood is known to escape its names', () => {
        const item = createItem({
            chain_id: mainnet.id,
            token_sends: [createAction('Bare &amp; Naked')],
        });

        expect(decodeRobinhoodTokenNames(item)).toBe(item);
    });

    it('returns the same references when nothing needs decoding', () => {
        const item = createItem({ token_sends: [createAction('Apple • Robinhood Token')] });
        const decoded = decodeRobinhoodTokenNames(item);

        expect(decoded.token_sends[0]).toBe(item.token_sends[0]);
    });

    it('tolerates an item whose token lists are absent', () => {
        const item = createItem({
            token_sends: undefined as unknown as TransactionHistoryItem['token_sends'],
            token_receives: undefined as unknown as TransactionHistoryItem['token_receives'],
        });

        expect(() => decodeRobinhoodTokenNames(item)).not.toThrow();
    });
});
