import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useAtomValue } from 'jotai';
import { useEffect } from 'react';

import { LoadingPanel } from '#/components/LoadingPanel.js';
import { isCardsEnabled } from '#/helpers/cards/isCardsEnabled.js';
import { resolveDepositAccount, resolveDepositEntryTarget } from '#/helpers/deposit/depositEntry.js';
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
 * method's Network step); a whitelist account (predictions/perps, FW-8386)
 * jumps straight to the remembered token's QR, else starts at "Select Token".
 * Cards opens Transfer as Tokens → Cards (or lands on tokens while the Cards
 * flag is off).
 */
function DepositIndex() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    const account = resolveDepositAccount(search.account, isCardsEnabled());
    const remembered = useAtomValue(depositSelectionAtom(account));

    useEffect(() => {
        const target = resolveDepositEntryTarget(account, remembered);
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
