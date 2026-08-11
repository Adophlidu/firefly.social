import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { dividedBy, multipliedBy, toFixed } from '@dimensiondev/web3/numbers';
import { BigNumber } from 'bignumber.js';
import { useMemo } from 'react';

import { DepositAmountInputType } from '#/hooks/deposit/depositAmountInputType.js';

interface DepositTokenLike {
    decimals: number;
    price?: number;
}

interface Options {
    value: string;
    inputType: DepositAmountInputType;
    depositToken: DepositTokenLike | null;
    /** When true, amount and USD value are the same (1:1 stablecoin). */
    isSameAsReceiveToken: boolean;
    useMarketPriceForSameToken?: boolean;
}

export function convertDepositUsdToTokenAmount(
    value: string,
    price: number,
    decimals: number,
    roundDown: boolean,
): string {
    const tokenAmount = dividedBy(value, price);
    return removeTrailingZeros(
        roundDown ? toFixed(tokenAmount, decimals, BigNumber.ROUND_DOWN) : toFixed(tokenAmount, decimals),
    );
}

export function useDepositAmountConversion({
    value,
    inputType,
    depositToken,
    isSameAsReceiveToken,
    useMarketPriceForSameToken = false,
}: Options) {
    return useMemo(() => {
        if (!depositToken) {
            return { amount: '0', usdValue: '0' };
        }
        if (isSameAsReceiveToken && !useMarketPriceForSameToken) {
            return { amount: value, usdValue: value };
        }
        if (inputType === DepositAmountInputType.Amount) {
            return {
                amount: value,
                usdValue: removeTrailingZeros(value ? toFixed(multipliedBy(value, depositToken.price ?? 0), 2) : '0'),
            };
        }
        return {
            amount: value
                ? convertDepositUsdToTokenAmount(
                      value,
                      depositToken.price ?? 1,
                      depositToken.decimals,
                      useMarketPriceForSameToken,
                  )
                : '0',
            usdValue: value,
        };
    }, [value, inputType, depositToken, isSameAsReceiveToken, useMarketPriceForSameToken]);
}
