'use client';

import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { isGreaterThan, leftShift, multipliedBy } from '@dimensiondev/web3/numbers';
import { formatTokenAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Trans } from '@lingui/react/macro';
import { BigNumber } from 'bignumber.js';
import { memo, useMemo } from 'react';

import { getNativeToken } from '#/helpers/getNativeToken.js';
import { useNativeTokenPrice } from '#/hooks/useNativeTokenPrice.js';
import { useTipsStore } from '#/store/useTipsStore.js';

interface EstimatedCostProps {
    gas: BigNumber;
    canFreeGas?: boolean;
}

export const EstimatedCost = memo<EstimatedCostProps>(function EstimatedCost({ gas, canFreeGas }) {
    const { token, recipient, tokenAmount } = useTipsStore();

    const isValidGas = !canFreeGas && isGreaterThan(gas, 0);
    const { data } = useNativeTokenPrice(
        {
            chainId: token?.chainId,
            networkType: recipient?.networkType,
        },
        !!recipient && !!token && isValidGas,
    );

    const costUsdtValue = useMemo(() => {
        const nativeToken =
            token && recipient?.networkType ? getNativeToken(recipient.networkType, token.chainId) : null;
        const tokenUsdtValue = token?.price && tokenAmount ? multipliedBy(token.price, tokenAmount) : null;
        const gasUsdtValue =
            !canFreeGas && data && isValidGas && nativeToken
                ? leftShift(gas, nativeToken.decimals).multipliedBy(data)
                : null;

        return tokenUsdtValue ? tokenUsdtValue.plus(gasUsdtValue || 0) : null;
    }, [data, token, isValidGas, gas, recipient?.networkType, tokenAmount, canFreeGas]);

    return (
        <div className="flex items-start justify-between gap-4 px-1 text-sm">
            <span className="text-second">
                <Trans>Estimated cost</Trans>
            </span>
            <span className="min-w-0 text-right">
                <span className="block font-semibold text-main">
                    {!costUsdtValue ? '-' : `$${formatPrice(costUsdtValue.toString())}`}
                </span>
                {token && tokenAmount ? (
                    <span className="block truncate text-xs text-second">
                        {formatTokenAmount(tokenAmount, { roundingMode: BigNumber.ROUND_HALF_UP })}{' '}
                        {token.symbol?.toUpperCase()}
                    </span>
                ) : null}
            </span>
        </div>
    );
});
