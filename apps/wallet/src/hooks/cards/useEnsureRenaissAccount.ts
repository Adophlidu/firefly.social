import { ensureRenaissAccount } from '@dimensiondev/renaiss/ensureRenaissAccount';
import {
    isRenaissAccountAt,
    type RenaissAccountStage,
    toRenaissAccountOrNull,
} from '@dimensiondev/renaiss/renaissAccountStage';
import type { RenaissAccount } from '@dimensiondev/renaiss/types';
import { FireflyApiError, UserRejectionError } from '@dimensiondev/utils/error';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { RENAISS_ACCOUNT_IN_PROGRESS_CODE, RENAISS_NO_ACCOUNT_CODES } from '#/constants/cards.js';
import { withPinCodeCheck } from '#/helpers/withPinCodeCheck.js';
import { createRenaissAccount, getRenaissAccount } from '#/providers/renaiss/renaissApi.js';
import { getRenaissAccountQueryOptions } from '#/queries/renaiss/getRenaissAccountQueryOptions.js';

export type EnsureRenaissAccountStatus = 'idle' | 'creating' | 'polling' | 'ready' | 'error';

export interface EnsureRenaissAccountOptions {
    /** `ready` (default) for a pull; `deposit` resolves once the hosted EOA exists, enough for a deposit. */
    until?: RenaissAccountStage;
    /** Called once when the account has not reached `until` yet, i.e. before a setup run that can take minutes. */
    onSetup?: () => void;
}

/**
 * A `GET account` error the poll waits through: 2700, the legacy "no account yet" codes 2699/2704,
 * and anything that is not a Firefly API error (network failure, request timeout).
 */
function isInProgressError(error: unknown) {
    if (!(error instanceof FireflyApiError) || !error.code) return true;
    return error.code === RENAISS_ACCOUNT_IN_PROGRESS_CODE || RENAISS_NO_ACCOUNT_CODES.has(error.code);
}

interface EnsureRun {
    ready: Promise<RenaissAccount>;
    /** Resolves once the hosted EOA exists (or the account is ready); rejects with `ready`. */
    deposit: Promise<RenaissAccount>;
}

function startEnsureRun(queryClient: QueryClient, onStatus: (status: EnsureRenaissAccountStatus) => void): EnsureRun {
    let resolveDeposit: (account: RenaissAccount) => void = () => {};
    let rejectDeposit: (error: unknown) => void = () => {};
    const deposit = new Promise<RenaissAccount>((resolve, reject) => {
        resolveDeposit = resolve;
        rejectDeposit = reject;
    });
    const { queryKey } = getRenaissAccountQueryOptions();
    const ready = ensureRenaissAccount({
        // createAccount needs the payment PIN hash when the account has a PIN (the backend signs
        // in and approves with the hosted EOA); a dismissed prompt ends the run instead of retrying.
        createAccount: () => withPinCodeCheck((privyCodeHash) => createRenaissAccount(privyCodeHash)),
        getAccount: () => getRenaissAccount(),
        until: 'ready',
        onStatus,
        onAccount: (account) => {
            const known = toRenaissAccountOrNull(account);
            if (known) queryClient.setQueryData(queryKey, known);
            if (isRenaissAccountAt(account, 'deposit')) resolveDeposit(account);
        },
        isInProgressError,
        isAbortError: (error) => error instanceof UserRejectionError,
    });
    ready.then(resolveDeposit, rejectDeposit);
    // Only `deposit` callers await it; without one its rejection must not go unhandled.
    deposit.catch(() => {});
    return { ready, deposit };
}

/** One setup run per page, shared by every caller, so concurrent calls never race. */
let inFlight: EnsureRun | null = null;

/**
 * Makes sure the Renaiss account has reached a stage: `ready` (default) before a pull, or `deposit`
 * (the hosted EOA exists, the approvals may still be pending) before a deposit. Resolves the account
 * (cached or `GET account`) when it already has; otherwise calls createAccount (with the payment
 * PIN hash when the user has one; it answers `pending` while the backend sets the account up) and
 * polls `GET account` every 1.5 s. createAccount is called again (it resumes) when the account is
 * still `none` 30 s after an attempt or stayed `pending` for 3 minutes (see
 * `ensureRenaissAccount`); the run gives up after 5 minutes with `RenaissAccountTimeoutError`, a
 * dismissed PIN prompt rejects with `UserRejectionError`, and calling `ensureAccount` again starts
 * over. Concurrent calls (several components, double clicks) share one in-flight run, which always
 * goes on to `ready`; every account it sees with an address is written into the `useRenaissAccount`
 * cache.
 */
export function useEnsureRenaissAccount() {
    const queryClient = useQueryClient();
    const [status, setStatus] = useState<EnsureRenaissAccountStatus>('idle');
    const [error, setError] = useState<unknown>(null);

    const ensureAccount = useCallback(
        async ({ until = 'ready', onSetup }: EnsureRenaissAccountOptions = {}): Promise<RenaissAccount> => {
            // The cached account when fresh, otherwise `GET account`; createAccount runs only when it is not there yet.
            const current = await queryClient.fetchQuery(getRenaissAccountQueryOptions()).catch(() => null);
            if (current && isRenaissAccountAt(current, until)) {
                setStatus('ready');
                return current;
            }

            onSetup?.();
            setError(null);
            // The run outlives a `safe` caller; once this call settled its steps must not move the status back.
            let settled = false;
            if (!inFlight) {
                const run = startEnsureRun(queryClient, (next) => {
                    if (!settled) setStatus(next);
                });
                inFlight = run;
                const clear = () => {
                    if (inFlight === run) inFlight = null;
                };
                run.ready.then(clear, clear);
            }
            const run = inFlight;
            // A caller that joins a run in progress has missed the `creating` step.
            setStatus((current) => (current === 'idle' || current === 'error' ? 'polling' : current));

            try {
                const account = await (until === 'deposit' ? run.deposit : run.ready);
                settled = true;
                setStatus('ready');
                return account;
            } catch (caught) {
                settled = true;
                setError(caught);
                setStatus('error');
                throw caught;
            }
        },
        [queryClient],
    );

    return { ensureAccount, status, error };
}
