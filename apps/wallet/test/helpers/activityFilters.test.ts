import { describe, expect, it } from 'vitest';

import {
    filterTransactionHistory,
    isMicroTransaction,
    isUnusualActivity,
    transactionUsdValue,
} from '#/helpers/activityFilters';
import type { TransactionHistoryItem } from '#/providers/types/Firefly';

function item(overrides: Partial<TransactionHistoryItem> = {}): TransactionHistoryItem {
    return {
        chain_id: 1,
        hash: '0x1',
        block_number: 1,
        tx_status: 'success' as TransactionHistoryItem['tx_status'],
        project_logo: '',
        project_name: '',
        timestamp: '1700000000',
        to_address: '0xwallet',
        from_address: '0xwallet',
        token_sends: [],
        token_receives: [],
        category: 'token_transfer' as TransactionHistoryItem['category'],
        ...overrides,
    };
}

function action(price: string, amount: string) {
    return {
        token: {
            address: '0xusdc',
            symbol: 'USDC',
            name: 'USD Coin',
            logo: null,
            decimal: 6,
            price,
        },
        amount,
        user_address: '0xwallet',
        recipient: '0xb',
        sender: '0xa',
    };
}

describe('transactionUsdValue', () => {
    it('sums sends and receives at token price', () => {
        const entry = item({
            token_sends: [action('1', '2')],
            token_receives: [action('0.5', '4')],
        });
        expect(transactionUsdValue(entry)).toBe(4);
    });

    it('tolerates missing prices', () => {
        const entry = item({ token_sends: [action('', '1')] });
        expect(transactionUsdValue(entry)).toBe(0);
    });
});

describe('isMicroTransaction', () => {
    it('flags transfers below the $0.1 threshold', () => {
        expect(isMicroTransaction(item({ token_sends: [action('1', '0.05')] }))).toBe(true);
        expect(isMicroTransaction(item({ token_sends: [action('1', '5')] }))).toBe(false);
    });

    it('keeps items without price data (never silently hidden)', () => {
        expect(isMicroTransaction(item({ token_sends: [action('', '0.001')] }))).toBe(false);
        expect(isMicroTransaction(item())).toBe(false);
    });
});

describe('isUnusualActivity', () => {
    it('flags receive-only transfers', () => {
        expect(isUnusualActivity(item({ token_receives: [action('1', '1')] }))).toBe(true);
        expect(isUnusualActivity(item({ token_sends: [action('1', '1')] }))).toBe(false);
        expect(isUnusualActivity(item({ token_sends: [action('1', '1')], token_receives: [action('1', '1')] }))).toBe(
            false,
        );
    });

    it('keeps Relay-delivered receives (predict/perps withdrawal delivery leg)', () => {
        const relayReceive = item({ project_name: 'Relay', token_receives: [action('1', '1')] });
        expect(isUnusualActivity(relayReceive)).toBe(false);
    });

    it('keeps receives from one of the user own addresses (case-insensitive)', () => {
        const own = new Set(['0xown']);
        const fromOwn = item({ token_receives: [{ ...action('1', '1'), sender: '0xOWN' }] });
        const fromOther = item({ token_receives: [action('1', '1')] });
        expect(isUnusualActivity(fromOwn, own)).toBe(false);
        expect(isUnusualActivity(fromOther, own)).toBe(true);
    });
});

describe('filterTransactionHistory', () => {
    const dust = item({ hash: '0xdust', token_sends: [action('1', '0.01')] });
    const airdrop = item({ hash: '0xairdrop', token_receives: [action('1', '3')] });
    const normal = item({ hash: '0xnormal', token_sends: [action('1', '25')] });

    it('returns everything untouched when both toggles are off', () => {
        expect(
            filterTransactionHistory([dust, airdrop, normal], {
                hideMicrotransactions: false,
                hideUnusualActivities: false,
            }),
        ).toEqual([dust, airdrop, normal]);
    });

    it('hides dust and receive-only transfers per toggle', () => {
        expect(
            filterTransactionHistory([dust, airdrop, normal], {
                hideMicrotransactions: true,
                hideUnusualActivities: true,
            }),
        ).toEqual([normal]);
    });

    it('forwards ownAddresses: own-address receives stay visible', () => {
        const fromOwn = item({ hash: '0xown', token_receives: [{ ...action('1', '3'), sender: '0xown' }] });
        expect(
            filterTransactionHistory(
                [airdrop, fromOwn],
                { hideMicrotransactions: false, hideUnusualActivities: true },
                new Set(['0xown']),
            ),
        ).toEqual([fromOwn]);
    });
});
