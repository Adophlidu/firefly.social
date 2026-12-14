import { SwapFromPage } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import type { SelectTokenSearch } from '#/providers/swap/types.js';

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

/** A picked token (address/chainId), plus the Transfer pair and anchor to restore (see `SelectTokenSearch`). */
interface GoBackOptions extends Pick<SelectTokenSearch, 'transferFrom' | 'transferTo' | 'anchor'> {
    token?: { address: string; chainId: number };
}

export function useGoBackAfterSelectToken(from?: SwapFromPage) {
    const navigate = useNavigate();

    return useCallback(
        ({ token, transferFrom, transferTo, anchor }: GoBackOptions = {}) => {
            // The Transfer page addresses its pair as from/to; other pages only
            // ever consumed address/chainId. The pair rides along on a cancel
            // too — without it the page would reset to its default pair.
            const search =
                from === SwapFromPage.Transfer
                    ? {
                          address: token?.address,
                          chainId: token?.chainId,
                          from: transferFrom,
                          to: transferTo,
                          ...(anchor ? { anchor } : {}),
                      }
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
