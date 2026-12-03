'use client';

import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { isGreaterThan, leftShift } from '@dimensiondev/web3/numbers';
import { Trans } from '@lingui/react/macro';
import type { BigNumber } from 'bignumber.js';
import { memo } from 'react';

import { getNativeToken } from '#/helpers/getNativeToken.js';
import { useNativeTokenPrice } from '#/hooks/useNativeTokenPrice.js';
import { useTipsStore } from '#/store/useTipsStore.js';

interface NetworkFeeProps {
    gas: BigNumber;
    canFreeGas?: boolean;
}

/** The gas the sender pays on top of the tip. Renders nothing when the transfer is sponsored or the fee is unknown. */
export const NetworkFee = memo<NetworkFeeProps>(function NetworkFee({ gas, canFreeGas }) {
    const { token, recipient } = useTipsStore();

    const isValidGas = !canFreeGas && isGreaterThan(gas, 0);
    const { data: nativeTokenPrice } = useNativeTokenPrice(
        {
            chainId: token?.chainId,
            networkType: recipient?.networkType,
        },
        !!recipient && !!token && isValidGas,
    );

    const nativeToken = token && recipient?.networkType ? getNativeToken(recipient.networkType, token.chainId) : null;
    if (!isValidGas || !nativeTokenPrice || !nativeToken) return null;

    const fee = leftShift(gas, nativeToken.decimals).multipliedBy(nativeTokenPrice);

    return (
        <p className="flex justify-center gap-1 text-small text-second">
            <Trans>Network fee</Trans>
            <span className="truncate">${formatPrice(fee.toString())}</span>
        </p>
    );
});
