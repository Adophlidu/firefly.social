import {
    RENAISS_ACCOUNT_PENDING_RETRY_INTERVAL,
    RENAISS_ACCOUNT_POLL_INTERVAL,
    RENAISS_ACCOUNT_POLL_TIMEOUT,
    RENAISS_ACCOUNT_RETRY_INTERVAL,
} from '#/constants.js';
import { isRenaissAccountAt, type RenaissAccountStage } from '#/renaissAccountStage.js';
import type { RenaissAccount } from '#/types.js';

export class RenaissAccountTimeoutError extends Error {
    override name = 'RenaissAccountTimeoutError';

    constructor() {
        super('Timed out waiting for the Cards account to become ready.');
    }
}

/** `creating` while the first createAccount runs, `polling` once it has ended without a usable account. */
export type EnsureRenaissAccountRunStatus = 'creating' | 'polling';

export interface EnsureRenaissAccountParams {
    /**
     * `POST createAccount`: answers at once with `status` (`pending` while the backend sets the
     * account up), resumes where a previous call stopped. Older backends block until setup ends.
     */
    createAccount: () => Promise<RenaissAccount>;
    /** `GET account`. */
    getAccount: () => Promise<RenaissAccount>;
    /** The stage to resolve at; `ready` by default. */
    until?: RenaissAccountStage;
    onStatus?: (status: EnsureRenaissAccountRunStatus) => void;
    /** Every account createAccount or `GET account` returned, e.g. to write it into a query cache. */
    onAccount?: (account: RenaissAccount) => void;
    /**
     * Whether a `GET account` error only means "keep waiting"; any other error fails the run.
     * Defaults to treating every error as transient.
     */
    isInProgressError?: (error: unknown) => boolean;
    /**
     * Whether a createAccount error ends the run at once (the user dismissed the payment PIN
     * prompt) instead of being retried later. Defaults to retrying every createAccount error.
     */
    isAbortError?: (error: unknown) => boolean;
    pollInterval?: number;
    /** How long after an ended attempt createAccount is called again for a `none` (or status-less) account. */
    retryInterval?: number;
    /** How long an account may stay `pending` before createAccount is called again. */
    pendingRetryInterval?: number;
    timeout?: number;
    now?: () => number;
    delay?: (ms: number) => Promise<void>;
}

function defaultDelay(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

interface CreateAttempt {
    /** Settles with the account createAccount returned, or `null` when it threw. */
    settled: Promise<RenaissAccount | null>;
    done: boolean;
    finishedAt: number;
    result: RenaissAccount | null;
}

/**
 * Sets up the Renaiss account until it reaches `until`: calls createAccount and polls `GET account`
 * every `pollInterval` meanwhile and afterwards. createAccount errors (2700, 2697, 2702, 1000, a
 * network error or a request timeout) are not fatal. Once an attempt has ended, createAccount is
 * called again (it resumes) when the account is `none` (or carries no `status`) `retryInterval`
 * later, or has stayed `pending` for `pendingRetryInterval`; a `pending` account is otherwise only
 * polled. Rejects with `RenaissAccountTimeoutError` after `timeout`, with a `GET account` error that
 * `isInProgressError` rejects, or at once with a createAccount error that `isAbortError` accepts.
 */
export async function ensureRenaissAccount({
    createAccount,
    getAccount,
    until = 'ready',
    onStatus,
    onAccount,
    isInProgressError = () => true,
    isAbortError = () => false,
    pollInterval = RENAISS_ACCOUNT_POLL_INTERVAL,
    retryInterval = RENAISS_ACCOUNT_RETRY_INTERVAL,
    pendingRetryInterval = RENAISS_ACCOUNT_PENDING_RETRY_INTERVAL,
    timeout = RENAISS_ACCOUNT_POLL_TIMEOUT,
    now = Date.now,
    delay = defaultDelay,
}: EnsureRenaissAccountParams): Promise<RenaissAccount> {
    /** When the account was first seen `pending` since the last createAccount, `null` otherwise. */
    let pendingSince: number | null = null;
    const observe = (account: RenaissAccount) => {
        onAccount?.(account);
        if (account.status === 'pending') pendingSince ??= now();
        else pendingSince = null;
        return isRenaissAccountAt(account, until);
    };
    const shouldRetry = (attempt: CreateAttempt) => {
        if (!attempt.done) return false;
        if (pendingSince !== null) return now() - pendingSince >= pendingRetryInterval;
        return now() - attempt.finishedAt >= retryInterval;
    };
    /** The createAccount error that ends the run, once one happened (set from the attempt's callback). */
    const aborted: { hit: boolean; error?: unknown } = { hit: false };
    const startAttempt = (): CreateAttempt => {
        const attempt: CreateAttempt = { settled: Promise.resolve(null), done: false, finishedAt: 0, result: null };
        attempt.settled = createAccount()
            .catch((error: unknown) => {
                if (isAbortError(error) && !aborted.hit) Object.assign(aborted, { hit: true, error });
                return null;
            })
            .then((account) => {
                attempt.done = true;
                attempt.finishedAt = now();
                attempt.result = account;
                return account;
            });
        return attempt;
    };

    const deadline = now() + timeout;
    let attempt = startAttempt();
    let attemptSeen = false;
    onStatus?.('creating');

    while (now() < deadline) {
        const tick = delay(Math.min(pollInterval, deadline - now()));
        await (attempt.done ? tick : Promise.race([tick, attempt.settled]));
        if (aborted.hit) throw aborted.error;

        if (attempt.done && !attemptSeen) {
            attemptSeen = true;
            if (attempt.result && observe(attempt.result)) return attempt.result;
            onStatus?.('polling');
        }

        try {
            const account = await getAccount();
            if (observe(account)) return account;
        } catch (error) {
            if (!isInProgressError(error)) throw error;
        }

        if (shouldRetry(attempt)) {
            attempt = startAttempt();
            attemptSeen = false;
            pendingSince = null;
        }
    }

    throw new RenaissAccountTimeoutError();
}
