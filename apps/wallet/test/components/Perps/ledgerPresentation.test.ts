import { describe, expect, it } from 'vitest';

import { ledgerPresentation, type LedgerUpdate } from '#/components/Perps/ledgerPresentation.js';

const owner = '0x14791697260E4c9A71f18484C51f1F5837Bd43cb';
const bridge = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';

function ledgerUpdate(delta: LedgerUpdate['delta']): LedgerUpdate {
    return { time: 1_761_000_000_000, hash: `0x${'a'.repeat(64)}`, delta };
}

/** The Relay withdraw leg: a `usdSend` from the perps account to the bridge's account. */
const relaySend = ledgerUpdate({
    type: 'send',
    user: owner.toLowerCase(),
    destination: bridge,
    sourceDex: '',
    destinationDex: '',
    token: 'USDC',
    amount: '7.45',
    usdcValue: '7.45',
    fee: '0',
    nativeTokenFee: '0',
    nonce: 1,
    feeToken: 'USDC',
});

describe('ledgerPresentation', () => {
    it('marks a send whose sender is the owner as a withdrawal', () => {
        expect(ledgerPresentation(relaySend, owner)).toEqual({ amount: '-$7.45', isWithdrawal: true });
    });

    it('marks a send whose destination is the owner as added funds', () => {
        const inbound = ledgerUpdate({
            type: 'send',
            user: bridge,
            destination: owner.toLowerCase(),
            sourceDex: '',
            destinationDex: '',
            token: 'USDC',
            amount: '7.45',
            usdcValue: '7.45',
            fee: '0',
            nativeTokenFee: '0',
            nonce: 1,
            feeToken: 'USDC',
        });
        expect(ledgerPresentation(inbound, owner)).toEqual({ amount: '+$7.45', isWithdrawal: false });
    });

    it('treats a send as added funds when no owner is known', () => {
        expect(ledgerPresentation(relaySend, undefined).isWithdrawal).toBe(false);
    });

    it('classifies native Hyperliquid deposit and withdraw entries', () => {
        expect(ledgerPresentation(ledgerUpdate({ type: 'deposit', usdc: '7.45' }), owner)).toEqual({
            amount: '+$7.45',
            isWithdrawal: false,
        });
        expect(ledgerPresentation(ledgerUpdate({ type: 'withdraw', usdc: '7.45', nonce: 1, fee: '1' }), owner)).toEqual(
            { amount: '-$7.45', isWithdrawal: true },
        );
    });

    it('classifies account class transfers by their direction', () => {
        expect(
            ledgerPresentation(ledgerUpdate({ type: 'accountClassTransfer', usdc: '7.45', toPerp: false }), owner)
                .isWithdrawal,
        ).toBe(true);
        expect(
            ledgerPresentation(ledgerUpdate({ type: 'accountClassTransfer', usdc: '7.45', toPerp: true }), owner)
                .isWithdrawal,
        ).toBe(false);
    });

    it('classifies other sender-named transfer types by their sender', () => {
        expect(
            ledgerPresentation(
                ledgerUpdate({ type: 'internalTransfer', usdc: '7.45', user: owner, destination: bridge, fee: '0' }),
                owner,
            ).isWithdrawal,
        ).toBe(true);
        expect(
            ledgerPresentation(
                ledgerUpdate({ type: 'subAccountTransfer', usdc: '7.45', user: bridge, destination: owner }),
                owner,
            ).isWithdrawal,
        ).toBe(false);
    });
});
