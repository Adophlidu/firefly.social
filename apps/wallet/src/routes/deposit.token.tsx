import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';

import { DepositTokenList } from '#/components/Deposit/DepositTokenList.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { NoResultsFallback } from '#/components/NoResultsFallback.js';
import { depositSearchSchema } from '#/helpers/deposit/depositSearch.js';
import { aggregateDepositTokens } from '#/helpers/deposit/depositSupportedTokens.js';
import { getPolymarketDepositAllSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketDepositAllSupportedTokensQueryOptions.js';

export const Route = createFileRoute('/deposit/token')({
    validateSearch: depositSearchSchema,
    component: DepositTokenPage,
});

/** "Select Token" of the Predictions/Perps deposit flows (Figma 2290:5367). */
function DepositTokenPage() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    const account = search.account === 'perps' ? 'perps' : 'predictions';
    // Deposits draw from the deposit whitelist (`supported_tokens/all`), not the
    // withdraw one — the two sets are maintained independently per direction.
    const { data: depositChains, isLoading } = useQuery(getPolymarketDepositAllSupportedTokensQueryOptions());
    const whitelist = useMemo(
        () => (depositChains ? aggregateDepositTokens(depositChains) : undefined),
        [depositChains],
    );

    return (
        <>
            <NavigationBar>
                <Trans>Select Token</Trans>
            </NavigationBar>
            <div className="flex w-full flex-1 flex-col gap-3 overflow-hidden px-4 pb-2 pt-3">
                {isLoading ? (
                    <LoadingPanel />
                ) : whitelist?.length ? (
                    <DepositTokenList
                        tokens={whitelist}
                        onSelect={(token) =>
                            navigate({
                                to: '/deposit/network',
                                search: { account, token: token.token_address },
                            })
                        }
                    />
                ) : (
                    <NoResultsFallback className="mt-8" message={<Trans>No tokens available</Trans>} />
                )}
            </div>
        </>
    );
}
