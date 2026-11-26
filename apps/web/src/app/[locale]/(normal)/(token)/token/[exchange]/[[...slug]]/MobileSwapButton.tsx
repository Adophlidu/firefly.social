'use client';

import { SwapIcon } from '@dimensiondev/icons/SwapIcon';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { SwapButton, type SwapButtonProps } from '#/components/TokenProfile/SwapButton.js';
import { useTradeInfo } from '#/components/TokenProfile/useTradeInfo.js';
import { useGeoblock } from '#/hooks/useGeoblock.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { captureTokenDetailSwapClickEvent } from '#/providers/telemetry/captureTokenDetailEvent.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

interface Props extends Omit<SwapButtonProps, 'swapProps'> {
    token: CoinGeckoToken;
}

/** The token header's Swap button; below md it shrinks to its icon so the symbol keeps room. */
export const MobileSwapButton = memo(function MobileSwapButton({ token, ...props }: Props) {
    const { t } = useLingui();
    const isLogin = useIsLoginFirefly();
    const tradeInfo = useTradeInfo(token);
    const tradeChainId = tradeInfo.chainId;
    const { isSwapBlocked } = useGeoblock();
    if (!tradeInfo.tradable || !isLogin || isSwapBlocked) return null;

    return (
        <SwapButton
            {...props}
            aria-label={t`Swap`}
            onBeforeOpen={captureTokenDetailSwapClickEvent}
            swapProps={
                tradeChainId
                    ? {
                          toToken: tradeInfo.address,
                          chainId: tradeChainId,
                      }
                    : undefined
            }
        >
            <SwapIcon width={16} height={16} />
            <span className="max-md:hidden">{t`Swap`}</span>
        </SwapButton>
    );
});
