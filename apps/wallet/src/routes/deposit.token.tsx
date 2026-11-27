import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';

import NoDataIllustration from '#/assets/firefly-wallet/no-data.svg';
import { DepositTokenList } from '#/components/Deposit/DepositTokenList.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { filterWhitelistDepositChains, type WhitelistDepositAccount } from '#/helpers/deposit/depositAccounts.js';
import { depositSearchSchema } from '#/helpers/deposit/depositSearch.js';
import { aggregateDepositTokens } from '#/helpers/deposit/depositSupportedTokens.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { getPolymarketDepositAllSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketDepositAllSupportedTokensQueryOptions.js';

export const Route = createFileRoute('/deposit/token')({
    validateSearch: depositSearchSchema,
    component: DepositTokenPage,
});

/**
 * "Select Token" of the shared whitelist deposit flow (Figma 2290:5367):
 * predictions and perps both draw from the same deposit whitelist, each
 * narrowed to the chain families its deposit address covers (FW-8386). A
 * single-network token skips straight to the QR — there is nothing to pick.
 */
function DepositTokenPage() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    // Only whitelist accounts route here; a bare or tokens deep link runs the
    // predictions list this picker was built for.
    const account: WhitelistDepositAccount = search.account === 'perps' ? search.account : 'predictions';
    // Deposits draw from the deposit whitelist (`supported_tokens/all`), not the
    // withdraw one — the two sets are maintained independently per direction.
    const { data: depositChains, isLoading } = useQuery(getPolymarketDepositAllSupportedTokensQueryOptions());
    // Filter before aggregating so tokens whose every chain was dropped vanish.
    const whitelist = useMemo(
        () =>
            depositChains ? aggregateDepositTokens(filterWhitelistDepositChains(account, depositChains)) : undefined,
        [account, depositChains],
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
                        onSelect={(token) => {
                            if (account === 'perps') {
                                captureWalletTelemetryEvent(
                                    WalletTelemetryEventId.PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN,
                                    {
                                        chain_id: token.chain_ids.length === 1 ? String(token.chain_ids[0]) : '',
                                        token_symbol: token.token_symbol,
                                    },
                                );
                            }
                            navigate(
                                token.chain_ids.length === 1
                                    ? {
                                          to: '/deposit/qr',
                                          search: { account, chain: token.chain_ids[0], token: token.token_address },
                                      }
                                    : { to: '/deposit/network', search: { account, token: token.token_address } },
                            );
                        }}
                    />
                ) : (
                    <NoResultsFallback
                        size="md"
                        illustration={NoDataIllustration}
                        message={<Trans>No tokens available</Trans>}
                    />
                )}
            </div>
        </>
    );
}
