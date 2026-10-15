import { Trans } from '@lingui/react/macro';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import { FundsNotArrivedError } from '#/constants/error.js';
import { closeSnackbar, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { isCompositeTransferLeg, isTransferLeg } from '#/helpers/transfer/accounts/registry.js';
import { runTransferLegs } from '#/helpers/transfer/runTransferLegs.js';
import type { TransferExecutionContext } from '#/hooks/transfer/accounts/types.js';
import { useTransferAccountLegs } from '#/hooks/transfer/useTransferAccounts.js';
import { store } from '#/store/index.js';
import { transferTokenAtom } from '#/store/transfer/transferSettings.js';

export type { TransferExecutionContext } from '#/hooks/transfer/accounts/types.js';

const TOAST_ID = 'unified-transfer';
const SUCCESS_PATH = '/';

/**
 * Executes one leg of the transfer matrix (FW-8185) on the accounts' adapters through
 * `runTransferLegs`, then maps the outcome to the page's toasts and navigation. Hub legs are settled
 * by their account (the fund hooks toast); a leg that settles here (a composite, Perps → Tokens)
 * toasts its completion here and goes home. A leg B failure reassures that the funds sit safely in
 * the embedded wallet — until the backend ships an orchestrated endpoint.
 */
export function useTransferExecution(context: TransferExecutionContext) {
    const { pair, amount, fromToken } = context;
    const navigate = useNavigate();
    const [isComposing, setIsComposing] = useState(false);
    const accounts = useTransferAccountLegs({ ...context, toastId: TOAST_ID, successPath: SUCCESS_PATH });

    const isPending = Object.values(accounts).some((account) => account.isPending) || isComposing;

    const execute = useCallback(() => {
        const { from, to } = pair;
        if (to === null || !isTransferLeg(from, to)) return;
        const isComposite = isCompositeTransferLeg(from, to);

        const rememberToken = () => {
            if (from === 'tokens' && fromToken) {
                store.set(transferTokenAtom(from, to), { tokenId: fromToken.address, chainId: fromToken.chainId });
            }
        };

        if (isComposite) setIsComposing(true);
        void runTransferLegs({
            fromId: from,
            toId: to,
            from: accounts[from],
            to: accounts[to],
            amount,
            fromToken,
            onHubDepositSuccess: rememberToken,
            onLegADelivered: () => closeSnackbar(TOAST_ID),
        })
            .then((outcome) => {
                switch (outcome.kind) {
                    case 'done':
                        if (outcome.leg.status === 'handed-off') return;
                        // A delayed leg has already toasted "arriving later".
                        if (outcome.leg.status === 'success') {
                            enqueueSuccessMessage(<Trans>Transfer completed.</Trans>);
                        }
                        navigate({ to: SUCCESS_PATH });
                        return;
                    case 'stopped-after-a':
                        // A delayed bridge cannot fund leg B; the funds are on their way to the Tokens account.
                        navigate({ to: SUCCESS_PATH });
                        return;
                    case 'b-failed':
                        // The failed hook already toasted its own error. When nothing arrived yet, leg A
                        // still settled, so the funds are on their way to the Tokens account: treat it
                        // like a delayed leg A instead of claiming they are already there.
                        if (FundsNotArrivedError.is(outcome.error)) {
                            enqueueSuccessMessage(<Trans>Your withdrawal is arriving later than usual.</Trans>, {
                                toastId: TOAST_ID,
                            });
                            navigate({ to: SUCCESS_PATH });
                            return;
                        }
                        enqueueSuccessMessage(<Trans>Your funds are safe in your Firefly Token account.</Trans>, {
                            toastId: TOAST_ID,
                        });
                        return;
                    case 'a-failed':
                    // No money moved; leg A has already reported its own failure.
                    case 'failed':
                        return;
                }
            })
            .finally(() => {
                if (isComposite) setIsComposing(false);
            });
    }, [accounts, amount, fromToken, navigate, pair]);

    return { execute, isPending, toastId: TOAST_ID };
}
