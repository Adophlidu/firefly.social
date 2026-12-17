import { Trans } from '@lingui/react/macro';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useRef, useState } from 'react';

import { portfolioAccountLabel } from '#/components/AccountSelectorCard.js';
import { FundsNotArrivedError, TransactionStatusUncertainError } from '#/constants/error.js';
import { closeSnackbar, enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import {
    getTransferAccountDescriptor,
    isCompositeTransferLeg,
    isTransferLeg,
} from '#/helpers/transfer/accounts/registry.js';
import { enqueueTransferProgress } from '#/helpers/transfer/enqueueTransferProgress.js';
import { resolveFirstTransferLeg, type TransferLegKind, type TransferPhase } from '#/helpers/transfer/progress.js';
import { runTransferLegs } from '#/helpers/transfer/runTransferLegs.js';
import type { TransferExecutionContext } from '#/hooks/transfer/accounts/types.js';
import { useTransferAccountLegs } from '#/hooks/transfer/useTransferAccounts.js';
import { store } from '#/store/index.js';
import { transferTokenAtom } from '#/store/transfer/transferSettings.js';

export type { TransferExecutionContext } from '#/hooks/transfer/accounts/types.js';

const TOAST_ID = 'unified-transfer';
/** Where a finished transfer lands. */
const SUCCESS_PATH = '/';

/**
 * Executes one leg of the transfer matrix (FW-8185) on the accounts' adapters through
 * `runTransferLegs`, then settles it: the executor owns the loading toast (the legs report their
 * phases and it draws them), the success toast and the navigation home, whichever leg ran. A failing
 * leg reports its own error. A leg B failure reassures that the funds sit safely in the embedded
 * wallet — until the backend ships an orchestrated endpoint.
 */
export function useTransferExecution(context: TransferExecutionContext) {
    const { pair, amount, fromToken } = context;
    const navigate = useNavigate();
    const [isRunning, setIsRunning] = useState(false);
    // The leg the running transfer is on; the legs only know their phase.
    const progressRef = useRef<{ leg: TransferLegKind; phase: TransferPhase | null } | null>(null);
    const onProgress = useCallback((phase: TransferPhase) => {
        const progress = progressRef.current;
        // A leg repeats a phase the executor already showed (`preparing`): keep the toast still.
        if (!progress || progress.phase === phase) return;
        progress.phase = phase;
        enqueueTransferProgress(TOAST_ID, progress.leg, phase);
    }, []);
    const accounts = useTransferAccountLegs({ ...context, toastId: TOAST_ID, onProgress });

    const isPending = Object.values(accounts).some((account) => account.isPending) || isRunning;

    const execute = useCallback(() => {
        const { from, to } = pair;
        if (to === null || !isTransferLeg(from, to)) return;
        const isComposite = isCompositeTransferLeg(from, to);

        const startLeg = (leg: TransferLegKind) => {
            progressRef.current = { leg, phase: null };
            onProgress('preparing');
        };

        setIsRunning(true);
        startLeg(resolveFirstTransferLeg(from, to));
        void runTransferLegs({
            fromId: from,
            toId: to,
            from: accounts[from],
            to: accounts[to],
            amount,
            onLegADelivered: () => startLeg('deposit'),
        })
            .then((outcome) => {
                switch (outcome.kind) {
                    case 'done':
                        closeSnackbar(TOAST_ID);
                        // The next transfer on this pair starts from the token this one spent, unless
                        // the leg is still settling (it may yet fail).
                        if (getTransferAccountDescriptor(from).isHub && fromToken && outcome.leg.status !== 'pending') {
                            store.set(transferTokenAtom(from, to), {
                                tokenId: fromToken.address,
                                chainId: fromToken.chainId,
                            });
                        }
                        // A delayed leg has already toasted "arriving later".
                        if (outcome.leg.status === 'success') {
                            enqueueSuccessMessage(
                                (!isComposite && outcome.leg.successMessage) || <Trans>Transfer completed.</Trans>,
                            );
                        }
                        navigate({ to: SUCCESS_PATH });
                        return;
                    case 'stopped-after-a': {
                        // A delayed bridge cannot fund leg B; the funds are on their way to the Tokens account,
                        // so the user has to finish the transfer to the To account once they land.
                        const toLabel = portfolioAccountLabel(to);
                        enqueueSuccessMessage(
                            <Trans>
                                It will arrive in your Tokens account. Transfer it to your {toLabel} once it lands.
                            </Trans>,
                            { toastId: TOAST_ID },
                        );
                        navigate({ to: SUCCESS_PATH });
                        return;
                    }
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
                        if (TransactionStatusUncertainError.is(outcome.error)) {
                            closeSnackbar(TOAST_ID);
                            return;
                        }
                        enqueueSuccessMessage(<Trans>Your funds are safe in your Firefly Token account.</Trans>, {
                            toastId: TOAST_ID,
                        });
                        return;
                    case 'not-started':
                        // No money moved and no leg ran, so no leg has said why.
                        closeSnackbar(TOAST_ID);
                        enqueueErrorMessage(<Trans>Network error. Please try again.</Trans>);
                        return;
                    case 'a-failed':
                    // No money moved; leg A has already reported its own failure.
                    case 'failed':
                        closeSnackbar(TOAST_ID);
                        return;
                }
            })
            .finally(() => {
                setIsRunning(false);
            });
    }, [accounts, amount, fromToken, navigate, onProgress, pair]);

    return { execute, isPending, toastId: TOAST_ID };
}
