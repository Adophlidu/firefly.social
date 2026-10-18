'use client';

import { cn } from '@dimensiondev/utils/cn';
import { getChainIcon } from '@dimensiondev/web3/chains/getChainIcon';
import { resolveDebankChain } from '@dimensiondev/web3/chains/resolveDebankChain';
import type { HTMLProps } from 'react';

import { resolveCoinGeckoChainIcon } from '#/resolveCoinGeckoChainIcon.js';

interface ChainIconProps extends HTMLProps<HTMLImageElement> {
    chainId: number | undefined;
    coingeckoChain?: string;
    size?: number;
    allowEmpty?: boolean;
}

export function ChainIcon({ chainId, coingeckoChain, size = 22, className, allowEmpty }: ChainIconProps) {
    const coingeckoChainIcon = coingeckoChain ? resolveCoinGeckoChainIcon(coingeckoChain) : undefined;
    const icon = getChainIcon(chainId) || coingeckoChainIcon || resolveDebankChain(chainId)?.logo_url;

    if (!icon && allowEmpty) return null;

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            key={chainId}
            src={icon ?? ''}
            width={size}
            height={size}
            style={{
                width: `${size}px`,
                height: `${size}px`,
            }}
            alt={`Blockchain: ${chainId}`}
            className={cn(`rounded-full`, className)}
        />
    );
}
