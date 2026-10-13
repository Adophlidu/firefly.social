import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useAtomValue } from 'jotai';
import { useEffect } from 'react';

import { LoadingPanel } from '#/components/LoadingPanel.js';
import { resolveDepositEntryTarget } from '#/helpers/deposit/depositEntry.js';
import { depositSearchSchema } from '#/helpers/deposit/depositSearch.js';
import { depositSelectionAtom } from '#/store/deposit/depositSelection.js';

export const Route = createFileRoute('/deposit/')({
    validateSearch: depositSearchSchema,
    component: DepositIndex,
});

/**
 * Client-side entry redirector: the remembered selection lives in localStorage
 * (unreadable in beforeLoad/SSR), so on mount it resolves where the flow starts.
 * Tokens always starts at "Select Method" (its remembered network only skips that
 * method's Network step); Predictions jumps straight to the remembered token's
 * QR, else starts at "Select Token"; Perps has no deposit flow of its own and
 * lands on the Transfer it ended in anyway (FW-8271).
 */
function DepositIndex() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    const account = search.account ?? 'tokens';
    const remembered = useAtomValue(depositSelectionAtom(account));

    useEffect(() => {
        const target = resolveDepositEntryTarget(account, remembered);
        if (target.to === '/transfer') {
            navigate({ to: target.to, search: target.search, replace: true });
            return;
        }
        navigate(
            target.to === '/deposit/qr'
                ? {
                      to: '/deposit/qr',
                      search: { account, chain: target.chainId, token: target.tokenAddress },
                      replace: true,
                  }
                : { to: target.to, search: { account }, replace: true },
        );
    }, [account, navigate, remembered]);

    return <LoadingPanel />;
}
