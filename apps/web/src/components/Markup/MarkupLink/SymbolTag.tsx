'use client';

import { resolveTokenPageUrl } from '@dimensiondev/web3/resolvers/resolveTokenPageUrl';
import { memo, useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { TokenTagHover } from '#/components/Markup/MarkupLink/TokenTagHover.js';
import type { MarkupLinkProps } from '#/components/Markup/MarkupLink/type.js';
import { resolveCoinGeckoChainId } from '#/helpers/resolveCoinGeckoChainId.js';
import { useTokenCoin } from '#/hooks/useTokenCoin.js';

export const SymbolTag = memo<Omit<MarkupLinkProps, 'post'>>(function SymbolTag({ title }) {
    const symbol = title?.startsWith('$') ? title.slice(1) : title;
    const [coin] = useTokenCoin(symbol);

    const tokenPageUrl = useMemo(() => {
        if (coin?.id) return resolveTokenPageUrl({ identity: coin.id, isCoinId: true });
        if (coin)
            return resolveTokenPageUrl({
                identity: symbol || coin.contract_address,
                chainId: coin.chain ? resolveCoinGeckoChainId(coin.chain) : undefined,
                address: coin.contract_address,
            });
        return resolveTokenPageUrl({ identity: symbol || '' });
    }, [coin, symbol]);

    if (!symbol) return null;
    // $123 or $100M
    if (symbol.match(/^\d+$/) || /^\d+(k|m|b|t)$/i.test(symbol)) return title;

    return (
        <TokenTagHover symbol={symbol}>
            <Link
                className="cursor-pointer text-highlight hover:underline"
                onClick={(e) => {
                    e.stopPropagation();
                }}
                prefetch={false}
                href={tokenPageUrl}
            >
                {title}
            </Link>
        </TokenTagHover>
    );
});
