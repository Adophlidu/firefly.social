import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo } from 'react';

import NoDataIllustration from '#/assets/firefly-wallet/no-data.svg';
import { DepositTokenList } from '#/components/Deposit/DepositTokenList.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { PERPS_DEPOSIT_TRANSFER_SEARCH } from '#/helpers/deposit/depositEntry.js';
import { depositSearchSchema } from '#/helpers/deposit/depositSearch.js';
import { aggregateDepositTokens } from '#/helpers/deposit/depositSupportedTokens.js';
import { getPolymarketDepositAllSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketDepositAllSupportedTokensQueryOptions.js';

export const Route = createFileRoute('/deposit/token')({
    validateSearch: depositSearchSchema,
    component: DepositTokenPage,
});

/** "Select Token" of the Predictions deposit flow (Figma 2290:5367). */
function DepositTokenPage() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    // The picker itself is predictions-only; a perps deep link bounces to the Transfer (FW-8271).
    const isPerps = search.account === 'perps';
    // Deposits draw from the deposit whitelist (`supported_tokens/all`), not the
    // withdraw one — the two sets are maintained independently per direction.
    const { data: depositChains, isLoading } = useQuery(getPolymarketDepositAllSupportedTokensQueryOptions());
    const whitelist = useMemo(
        () => (depositChains ? aggregateDepositTokens(depositChains) : undefined),
        [depositChains],
    );

    useEffect(() => {
        if (isPerps) navigate({ to: '/transfer', search: PERPS_DEPOSIT_TRANSFER_SEARCH, replace: true });
    }, [isPerps, navigate]);

    if (isPerps) return <LoadingPanel />;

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
                                search: { account: 'predictions', token: token.token_address },
                            })
                        }
                    />
                ) : (
                    <NoResultsFallback
                        icon={<NoDataIllustration width={120} height={96} className="text-third" />}
                        className="mt-8"
                        message={<Trans>No tokens available</Trans>}
                    />
                )}
            </div>
        </>
    );
}
