import { describe, expect, test } from 'vitest';

import { isRenaissAccountAt, isRenaissAccountReady, toRenaissAccountOrNull } from '#/renaissAccountStage.js';
import type { RenaissAccount } from '#/types.js';

function account(extra: Partial<RenaissAccount> = {}): RenaissAccount {
    return {
        network: 'mainnet',
        chainId: 56,
        ready: false,
        status: 'none',
        onboarded: false,
        ownerWalletAddress: null,
        depositAddress: null,
        fireflyWalletAddress: null,
        permit2Approved: false,
        ...extra,
    };
}

/** The hosted EOA exists (it can receive USDT) but the approvals are still pending. */
const DEPOSIT = { status: 'pending' as const, onboarded: true, ownerWalletAddress: '0xe0a', depositAddress: '0xe0a' };

describe('isRenaissAccountReady', () => {
    test('accepts `ready: true` or `status: ready`', () => {
        expect(isRenaissAccountReady(null)).toBe(false);
        expect(isRenaissAccountReady(account({ status: 'pending' }))).toBe(false);
        expect(isRenaissAccountReady(account({ ready: true }))).toBe(true);
        expect(isRenaissAccountReady(account({ status: 'ready' }))).toBe(true);
    });
});

describe('isRenaissAccountAt', () => {
    test('is false without an account', () => {
        expect(isRenaissAccountAt(null, 'deposit')).toBe(false);
        expect(isRenaissAccountAt(account(), 'deposit')).toBe(false);
    });

    test('reaches `deposit` once the hosted EOA exists, `ready` only when ready', () => {
        expect(isRenaissAccountAt(account(DEPOSIT), 'deposit')).toBe(true);
        expect(isRenaissAccountAt(account(DEPOSIT), 'ready')).toBe(false);
        expect(isRenaissAccountAt(account({ ...DEPOSIT, ready: true, permit2Approved: true }), 'ready')).toBe(true);
        expect(isRenaissAccountAt(account({ ...DEPOSIT, status: 'ready' }), 'ready')).toBe(true);
    });

    test('`onboarded` alone (SIWE done, no address yet) is not a deposit stage', () => {
        expect(isRenaissAccountAt(account({ onboarded: true, status: 'pending' }), 'deposit')).toBe(false);
    });
});

describe('toRenaissAccountOrNull', () => {
    test('maps the empty account (`status: none`) to null', () => {
        expect(toRenaissAccountOrNull(undefined)).toBeNull();
        expect(toRenaissAccountOrNull(account())).toBeNull();
        expect(toRenaissAccountOrNull(account({ onboarded: true, status: 'pending' }))).toBeNull();
    });

    test('keeps an account with a hosted EOA', () => {
        const withAddress = account(DEPOSIT);
        expect(toRenaissAccountOrNull(withAddress)).toBe(withAddress);
    });
});
