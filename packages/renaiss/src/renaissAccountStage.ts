import type { RenaissAccount } from '#/types.js';

/**
 * How far account setup must get: `ready` (SIWE done and the contracts approved, needed to pull) or
 * `deposit` (the hosted EOA exists, enough to receive USDT).
 */
export type RenaissAccountStage = 'ready' | 'deposit';

/** Whether the account is fully set up: `ready === true` or `status === 'ready'`. */
export function isRenaissAccountReady(account: RenaissAccount | null | undefined) {
    return !!account && (account.ready === true || account.status === 'ready');
}

/** Whether the account has reached `stage`. `GET account` sets `depositAddress` once the hosted EOA exists. */
export function isRenaissAccountAt(account: RenaissAccount | null | undefined, stage: RenaissAccountStage) {
    if (!account) return false;
    if (isRenaissAccountReady(account)) return true;
    return stage === 'deposit' && !!account.depositAddress;
}

/**
 * `GET account` answers code 0 with `ready: false` and null addresses when the account was never
 * created (`status: 'none'`). Such an account maps to `null`, so `null` keeps meaning "no account"
 * for every consumer.
 */
export function toRenaissAccountOrNull(account: RenaissAccount | null | undefined): RenaissAccount | null {
    if (!account) return null;
    if (!isRenaissAccountReady(account) && !account.depositAddress) return null;
    return account;
}
