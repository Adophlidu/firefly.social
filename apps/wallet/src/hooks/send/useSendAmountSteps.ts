import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';
import { useRouter } from '@tanstack/react-router';
import { useCallback, useMemo } from 'react';

import { buildSendFlowSteps } from '#/components/Send/SendFlowSteps.js';
import { RoutePath, useSendStepSearch } from '#/components/SendTransactionModal/types.js';
import { sendChainName } from '#/helpers/send/sendChainName.js';
import type { Token } from '#/providers/types/Transfer.js';

/**
 * The stepper steps of the amount page (the four wizard nodes with their chosen
 * marks), shared by the tokens and the composite amount forms.
 */
export function useSendFormSteps({
    token,
    hasRecipient,
    recipientAddress,
}: {
    token: Token;
    hasRecipient: boolean;
    recipientAddress?: string;
}) {
    return useMemo(
        () =>
            buildSendFlowSteps({
                token,
                chainId: token.chainId,
                chainName: sendChainName(token.chainId, token.chain),
                recipientAddress: hasRecipient ? recipientAddress : undefined,
            }),
        [hasRecipient, recipientAddress, token],
    );
}

/**
 * Stepper navigation of the amount page: tapping a completed node goes back to
 * that step; the recipient step carries a not-yet-valid address as its keyword.
 */
export function useSendAmountStepClick(to: string) {
    const router = useRouter();
    const sendSearch = useSendStepSearch();
    return useCallback(
        (index: number) => {
            switch (index) {
                case 0:
                    router.navigate({ to: RoutePath.SelectToken, search: sendSearch });
                    return;
                case 1:
                    router.navigate({ to: RoutePath.SelectNetwork, search: sendSearch });
                    return;
                case 2:
                    router.navigate({
                        to: RoutePath.SearchRecipients,
                        search: isValidAddress(to) ? sendSearch : { ...sendSearch, keyword: to || '' },
                    });
                    return;
            }
        },
        [router, sendSearch, to],
    );
}
