import type { NetworkType } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import type { EthereumSchemaType } from '@dimensiondev/web3/enums';
import type { FungibleToken } from '@dimensiondev/web3/types';
import { BigNumber } from 'bignumber.js';
import { type HTMLProps, useMemo } from 'react';

import { TokenIcon } from '#/components/Tips/TokenIcon.js';
import { formatCurrency } from '#/helpers/formatCurrency.js';
import { formatFungibleTokenToDebankToken } from '#/helpers/formatToken.js';
import { useChainContext } from '#/hooks/useChainContext.js';
import { useFungibleTokenPrice } from '#/hooks/useFungibleTokenPrice.js';

interface Props extends HTMLProps<HTMLDivElement> {
    amount?: string;
    token?: FungibleToken<number, EthereumSchemaType> | null;
    chainId?: number;
    networkType: NetworkType;
}

export function TokenValue({ className, token, amount, chainId: overrideChainId, networkType, ...rest }: Props) {
    const { chainId } = useChainContext({
        chainId: overrideChainId,
        networkType,
    });

    const { data: tokenPrice = 0 } = useFungibleTokenPrice(token?.address, { chainId, networkType });

    const priceUSD = useMemo(() => {
        if (!tokenPrice || !amount) return;
        return formatCurrency(new BigNumber(amount).times(tokenPrice), 'USD', { onlyRemainTwoOrZeroDecimal: true });
    }, [amount, tokenPrice]);

    return amount && token ? (
        <div className={cn('flex flex-col gap-1', className)} {...rest}>
            <div className="flex items-center justify-center gap-x-1">
                <strong className="text-2xl font-bold">{amount}</strong>
                <TokenIcon token={formatFungibleTokenToDebankToken(token)} tokenSize={24} disableChainIcon />
            </div>
            {priceUSD ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">{`\u2248 ${priceUSD ?? '0'}`}</div>
            ) : null}
        </div>
    ) : null;
}
