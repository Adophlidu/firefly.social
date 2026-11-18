import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidatePerpsQueries } from '#/helpers/invalidatePerpsQueries.js';
import { parsePerpsUsdcAmount } from '#/helpers/perpsUsdcAmount.js';
import { resolvePerpsWithdrawOutcome } from '#/helpers/perpsWithdrawStatus.js';
import type { TransferProgressReporter } from '#/helpers/transfer/progress.js';
import { waitForPerpsWithdrawStatus } from '#/helpers/waitForPerpsWithdrawStatus.js';
import { withPinCodeCheck } from '#/helpers/withPinCodeCheck.js';
import type { PerpsWithdrawDestination, PerpsWithdrawStatus } from '#/providers/types/Firefly.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

export interface PerpsWithdrawParams {
    /** Human-readable USDC amount (e.g. "12.5"). */
    amount: string;
    /** Relay destination chain id (EVM chain id, or 101 for Solana). */
    destinationChainId: number;
    /** Destination token address; the zero address means the native asset. */
    destinationCurrency: string;
    /** `polymarket` withdraws into the user's own Predictions wallet; left out, into their embedded wallet. */
    destination?: PerpsWithdrawDestination;
    slippage?: string;
    /** Fired when the bridge reports `delayed`: funds arriving later, not lost. */
    onDelayed?: (status: PerpsWithdrawStatus) => void;
    /** The Transfer page follows the withdrawal's phases on its toast. */
    onProgress?: TransferProgressReporter;
}

/**
 * Relay-backed perps withdrawal (FW-8185): submits through the backend — which
 * signs with the Privy wallet server-side — then polls the status to settlement.
 * Replaces the client-side `perps-core withdraw3` call ($1 fee, Arbitrum-only);
 * the Relay route is multi-destination and fee-free.
 */
export function usePerpsWithdraw() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
            amount,
            destinationChainId,
            destinationCurrency,
            destination,
            slippage,
            onDelayed,
            onProgress,
        }: PerpsWithdrawParams) => {
            const rawAmount = parsePerpsUsdcAmount(amount);
            if (!rawAmount) throw new Error('Invalid withdrawal amount');

            // The backend checks the payment PIN on submit when the user enabled one; the check
            // asks for it only then, and retries with it if the backend still asks.
            const { requestId } = await withPinCodeCheck((privyCodeHash) => {
                onProgress?.('submitting');
                return getFireflyEndpoint().perpsWithdrawExecute({
                    destinationChainId: String(destinationChainId),
                    destinationCurrency,
                    amount: rawAmount,
                    slippage,
                    ...(destination ? { destination } : {}),
                    ...(privyCodeHash ? { privy_code_hash: privyCodeHash } : {}),
                });
            });
            onProgress?.('bridging');
            const status = await waitForPerpsWithdrawStatus(requestId);
            if (resolvePerpsWithdrawOutcome(status) === 'delayed') onDelayed?.(status);
            return status;
        },
        async onSuccess() {
            await Promise.all([
                invalidatePerpsQueries(queryClient),
                queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] }),
            ]);
        },
    });
}
