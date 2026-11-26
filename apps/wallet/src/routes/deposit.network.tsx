import { privyVisibleChains } from '@dimensiondev/web3/chains/eth';
import { getChainInfo } from '@dimensiondev/web3/chains/getChainInfo';
import { solana } from '@dimensiondev/web3/chains/sol';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';

import { DepositNetworkList, type DepositNetworkOption } from '#/components/Deposit/DepositNetworkList.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { filterWhitelistDepositChains, isWhitelistDepositAccount } from '#/helpers/deposit/depositAccounts.js';
import { depositSearchSchema } from '#/helpers/deposit/depositSearch.js';
import { findDepositChainToken, resolveDepositTokenSymbol } from '#/helpers/deposit/depositSupportedTokens.js';
import { getPolymarketDepositAllSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketDepositAllSupportedTokensQueryOptions.js';

export const Route = createFileRoute('/deposit/network')({
    validateSearch: depositSearchSchema,
    component: DepositNetworkPage,
});

const TRON_CHAIN_INFO = getChainInfo('tron', undefined);

/**
 * "Select Network" (Figma 2290:5472): the tokens account picks any network its
 * embedded wallet lives on; a whitelist account (predictions/perps)
 * lists the chains its whitelisted token is depositable on — narrowed to the
 * chain families that account's deposit address covers (FW-8386).
 */
function DepositNetworkPage() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    const account = search.account ?? 'tokens';
    const isWhitelist = isWhitelistDepositAccount(account);

    const { data: depositChains, isLoading: isLoadingDepositChains } = useQuery({
        ...getPolymarketDepositAllSupportedTokensQueryOptions(),
        enabled: isWhitelist,
    });
    // The picked token is matched by symbol: Select Token passes a representative
    // address, which may belong to another chain's variant of the token.
    const pickedSymbol = search.token
        ? (resolveDepositTokenSymbol(depositChains ?? [], search.token) ?? search.token)
        : undefined;

    const networks: DepositNetworkOption[] =
        account === 'tokens'
            ? [
                  ...privyVisibleChains.map((chain) => ({ chainId: chain.id, chainName: chain.name })),
                  { chainId: solana.id, chainName: 'Solana' },
              ]
            : filterWhitelistDepositChains(account, depositChains ?? [])
                  .filter((chain) => (pickedSymbol ? Boolean(findDepositChainToken(chain, pickedSymbol)) : true))
                  .map((chain) => ({
                      chainId: chain.chain_id,
                      chainName: chain.chain_name ?? '',
                      icon: chain.chain_type === 'tron' ? TRON_CHAIN_INFO?.icon : undefined,
                  }));

    const isLoading = isWhitelist && isLoadingDepositChains;

    return (
        <>
            <NavigationBar>
                <Trans>Select Network</Trans>
            </NavigationBar>
            <div className="flex w-full flex-1 flex-col gap-3 overflow-hidden px-4 pb-2 pt-3">
                {isLoading ? <LoadingPanel /> : <DepositNetworkList networks={networks} onSelect={onSelect} />}
            </div>
        </>
    );

    function onSelect(chainId: number) {
        navigate({ to: '/deposit/qr', search: { account, chain: chainId, token: search.token } });
    }
}
