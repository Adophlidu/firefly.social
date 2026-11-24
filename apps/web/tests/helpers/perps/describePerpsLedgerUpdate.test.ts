import { describe, expect, test } from 'vitest';

import { describePerpsLedgerUpdate } from '#/helpers/perps/describePerpsLedgerUpdate.js';

const me = '0xaaaa000000000000000000000000000000000001';
const other = '0xbbbb000000000000000000000000000000000002';

describe('describePerpsLedgerUpdate', () => {
    test('signs deposits as incoming and withdrawals as outgoing', () => {
        expect(describePerpsLedgerUpdate({ type: 'deposit', usdc: '100' }, me)).toMatchObject({
            kind: 'deposit',
            amount: 100,
        });
        expect(describePerpsLedgerUpdate({ type: 'withdraw', usdc: '40' }, me)).toMatchObject({
            kind: 'withdraw',
            amount: -40,
        });
    });

    test('tells a received transfer from a sent one by its destination', () => {
        const received = { type: 'internalTransfer', usdc: '5', user: other, destination: me.replace('aaaa', 'AAAA') };
        const sent = { type: 'internalTransfer', usdc: '5', user: me, destination: other };

        expect(describePerpsLedgerUpdate(received, me)).toMatchObject({ kind: 'received', amount: 5 });
        expect(describePerpsLedgerUpdate(sent, me)).toMatchObject({ kind: 'sent', amount: -5 });
    });

    test('keeps the token of a non-USDC transfer', () => {
        const spot = { type: 'spotTransfer', token: 'HYPE:0x0d01', amount: '3', usdcValue: '90', destination: other };

        expect(describePerpsLedgerUpdate(spot, me)).toEqual({
            kind: 'sent',
            amount: -3,
            token: 'HYPE',
            type: 'spotTransfer',
        });
    });

    test('moves between spot and perps follow toPerp', () => {
        expect(describePerpsLedgerUpdate({ type: 'accountClassTransfer', usdc: '10', toPerp: true }, me)).toMatchObject(
            {
                kind: 'to-perps',
                amount: 10,
            },
        );
        expect(
            describePerpsLedgerUpdate({ type: 'accountClassTransfer', usdc: '10', toPerp: false }, me),
        ).toMatchObject({
            kind: 'to-spot',
            amount: -10,
        });
    });

    test('labels vault moves, liquidations and unknown types', () => {
        expect(describePerpsLedgerUpdate({ type: 'vaultDeposit', usdc: '7' }, me)).toMatchObject({ amount: -7 });
        expect(describePerpsLedgerUpdate({ type: 'vaultWithdraw', netWithdrawnUsd: '8' }, me)).toMatchObject({
            kind: 'vault-withdraw',
            amount: 8,
        });
        expect(describePerpsLedgerUpdate({ type: 'liquidation' }, me)).toEqual({
            kind: 'liquidation',
            type: 'liquidation',
        });
        expect(describePerpsLedgerUpdate({ type: 'borrowLend' }, me)).toEqual({ kind: 'other', type: 'borrowLend' });
    });
});
