import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import { formatTokenFromFireflyTokenAsset } from '#/helpers/formatTokenFromFireflyTokenAsset.js';
import { useMultiChainTokens } from '#/hooks/useMultiChainTokens.js';
import type { Token } from '#/providers/types/Transfer.js';
import { getPolymarketWithdrawSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketWithdrawSupportedTokensQueryOptions.js';

/**
 * The assets a Send flow can pick from (FW-8185): the tokens account sends its
 * own multichain assets, predictions draws from the Polymarket withdraw
 * whitelist, and perps from its Arbitrum USDC balance.
 */
export function useSendAccountTokens(account: PortfolioAccount | undefined) {
    const { data: rawData, isLoading } = useMultiChainTokens();
    const allTokens = useMemo(
        () => rawData?.tokenAssets?.map((token) => formatTokenFromFireflyTokenAsset(token)) ?? [],
        [rawData],
    );

    const { data: withdrawWhitelist } = useQuery({
        ...getPolymarketWithdrawSupportedTokensQueryOptions(),
        enabled: account === 'predictions',
    });

    const data = useMemo(() => {
        if (account === 'perps') {
            return allTokens.filter(
                (token) =>
                    token.chainId === ARBITRUM_CHAIN_ID &&
                    token.id.toLowerCase() === ARBITRUM_USDC_ADDRESS.toLowerCase(),
            );
        }
        if (account === 'predictions' && withdrawWhitelist?.length) {
            const supported = new Set(
                withdrawWhitelist.map((token) => `${token.chain_id}-${token.token_address.toLowerCase()}`),
            );
            return allTokens.filter((token) => supported.has(`${token.chainId}-${String(token.id).toLowerCase()}`));
        }
        return allTokens;
    }, [account, allTokens, withdrawWhitelist]);

    return { data: data as Token[], isLoading };
}
