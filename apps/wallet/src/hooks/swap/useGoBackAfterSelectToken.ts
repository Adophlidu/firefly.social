import { SwapFromPage } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

function resolveBackPath(from?: SwapFromPage): string {
    if (!from) return '/swap';

    switch (from) {
        case SwapFromPage.Swap:
            return '/swap';
        case SwapFromPage.BetWithdraw:
            return '/bet/withdraw';
        case SwapFromPage.BetDeposit:
            return '/bet/deposit';
        case SwapFromPage.PerpsDeposit:
            return '/perps/deposit';
        case SwapFromPage.Transfer:
            return '/transfer';
        default:
            safeUnreachable(from);
            return '/swap';
    }
}

/** A picked token (address/chainId), plus the Transfer pair to restore (see `SelectTokenSearch`). */
interface GoBackOptions {
    token?: { address: string; chainId: number };
    transferFrom?: 'tokens' | 'predictions' | 'perps';
    transferTo?: 'tokens' | 'predictions' | 'perps';
}

export function useGoBackAfterSelectToken(from?: SwapFromPage) {
    const navigate = useNavigate();

    return useCallback(
        ({ token, transferFrom, transferTo }: GoBackOptions = {}) => {
            // The Transfer page addresses its pair as from/to; other pages only
            // ever consumed address/chainId. The pair rides along on a cancel
            // too — without it the page would reset to its default pair.
            const search =
                from === SwapFromPage.Transfer
                    ? { address: token?.address, chainId: token?.chainId, from: transferFrom, to: transferTo }
                    : token;
            navigate({
                to: resolveBackPath(from),
                search,
                replace: true,
            });
        },
        [from, navigate],
    );
}
