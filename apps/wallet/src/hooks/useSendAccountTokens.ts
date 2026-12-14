import { NetworkType } from '@dimensiondev/enums';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { isValidChainIdEthereum } from '@dimensiondev/web3/chains/isValidChainIdEthereum';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { RENAISS_NETWORK } from '#/constants/cards.js';
import { formatTokenFromFireflyTokenAsset } from '#/helpers/formatTokenFromFireflyTokenAsset.js';
import { isCompositeSendToken } from '#/helpers/send/isCompositeSendToken.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useMultiChainTokens } from '#/hooks/useMultiChainTokens.js';
import type { WithdrawSupportedToken } from '#/providers/types/Firefly.js';
import type { Token } from '#/providers/types/Transfer.js';
import { getPolymarketWithdrawSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketWithdrawSupportedTokensQueryOptions.js';
import { getRenaissFundingQueryOptions } from '#/queries/renaiss/getRenaissFundingQueryOptions.js';

/** A withdraw-whitelist entry as a Send row: holdings are irrelevant to it — the sendable balance is the account's withdrawable USD. */
function whitelistRowToToken(supported: WithdrawSupportedToken): Token | null {
    // Leg B transfers on EVM or Solana only; a whitelist chain outside both cannot be sent to.
    const networkType = isSolanaChain(supported.chain_id)
        ? NetworkType.Solana
        : isValidChainIdEthereum(supported.chain_id)
          ? NetworkType.Ethereum
          : null;
    if (!networkType) return null;
    return {
        chainId: supported.chain_id,
        balance: '0',
        usdValue: 0,
        chain: supported.chain_name,
        networkType,
        custom: false,
        amount: 0,
        decimals: supported.token_decimals,
        displaySymbol: supported.token_symbol,
        id: supported.token_address,
        isCore: false,
        isVerified: true,
        isWallet: false,
        logoUrl: supported.token_icon,
        name: supported.token_name,
        optimizedSymbol: supported.token_symbol,
        price: 0,
        price24hChange: 0,
        protocolId: '',
        rawAmount: '0',
        rawAmountHexStr: '0x0',
        symbol: supported.token_symbol,
        timeAt: 0,
    };
}

/** The Cards account's own token (USDT on the Renaiss chain) as a Send row, with the whitelist's logo when it lists it. */
function cardsTokenRow(
    funding: { chainId: number; chainName: string; token: { address: string; symbol: string; decimals: number } },
    whitelist: Token[],
): Token {
    const listed = whitelist.find(
        (token) =>
            token.chainId === funding.chainId && String(token.id).toLowerCase() === funding.token.address.toLowerCase(),
    );
    if (listed) return listed;
    // The Renaiss chain is always EVM (BSC, or Chapel on testnet), which the whitelist may not list.
    return {
        chainId: funding.chainId,
        balance: '0',
        usdValue: 0,
        chain: funding.chainName,
        networkType: NetworkType.Ethereum,
        custom: false,
        amount: 0,
        decimals: funding.token.decimals,
        displaySymbol: funding.token.symbol,
        id: funding.token.address,
        isCore: false,
        isVerified: true,
        isWallet: false,
        logoUrl: '',
        name: funding.token.symbol,
        optimizedSymbol: funding.token.symbol,
        price: 1,
        price24hChange: 0,
        protocolId: '',
        rawAmount: '0',
        rawAmountHexStr: '0x0',
        symbol: funding.token.symbol,
        timeAt: 0,
    };
}

/**
 * The assets a Send flow can pick from (FW-8185): the tokens account sends its
 * own multichain holdings, while Predictions and Perps list the Polymarket
 * withdraw whitelist — the sendable universe for their withdraw leg — directly,
 * not the EOA's holdings of it. Cards (FW-8222) sends straight from the Renaiss
 * withdrawal, which moves its own USDT as is and relays anything else: its USDT
 * first, then the same whitelist on mainnet (testnet has no Relay route).
 */
export function useSendAccountTokens(account: PortfolioAccount | undefined) {
    const { data: rawData, isLoading } = useMultiChainTokens();
    const allTokens = useMemo(
        () => rawData?.tokenAssets?.map((token) => formatTokenFromFireflyTokenAsset(token)) ?? [],
        [rawData],
    );

    const isWhitelistAccount = account === 'predictions' || account === 'perps';
    const isCards = account === 'cards';
    const { data: withdrawWhitelist, isLoading: isWhitelistLoading } = useQuery({
        ...getPolymarketWithdrawSupportedTokensQueryOptions(),
        enabled: isWhitelistAccount || (isCards && RENAISS_NETWORK === 'mainnet'),
    });
    const { accountAddress } = useRenaissAccount();
    const { data: funding, isLoading: isFundingLoading } = useQuery({
        ...getRenaissFundingQueryOptions(accountAddress),
        enabled: isCards && !!accountAddress,
    });

    const data = useMemo(() => {
        if (isCards) {
            if (!funding) return [];
            const whitelist = (withdrawWhitelist ?? [])
                .map(whitelistRowToToken)
                .filter((token): token is Token => token !== null);
            const own = cardsTokenRow(funding, whitelist);
            return [
                own,
                ...whitelist.filter(
                    (token) =>
                        !(
                            token.chainId === own.chainId &&
                            String(token.id).toLowerCase() === String(own.id).toLowerCase()
                        ),
                ),
            ];
        }
        // Never the EOA's holdings while the whitelist is missing: the withdraw leg cannot deliver them.
        if (isWhitelistAccount) {
            return (withdrawWhitelist ?? [])
                .map(whitelistRowToToken)
                .filter((token): token is Token => token !== null && isCompositeSendToken(token));
        }
        return allTokens;
    }, [allTokens, funding, isCards, isWhitelistAccount, withdrawWhitelist]);

    const loading = isCards
        ? isFundingLoading || (RENAISS_NETWORK === 'mainnet' && isWhitelistLoading)
        : isWhitelistAccount
          ? isWhitelistLoading
          : isLoading;
    return { data: data as Token[], isLoading: loading };
}
