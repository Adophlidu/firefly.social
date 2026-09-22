'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { InteractiveTippy } from '@dimensiondev/ui/InteractiveTippy';
import { useTippyContext } from '@dimensiondev/ui/TippyContext';
import { resolveTokenPageUrl } from '@dimensiondev/web3/resolvers/resolveTokenPageUrl';
import { memo, useMemo, useState } from 'react';

import { Link } from '#/components/Link.js';
import type { MarkupLinkProps } from '#/components/Markup/MarkupLink/type.js';
import { dynamic } from '#/esm/dynamic.js';
import { resolveCoinGeckoChainId } from '#/helpers/resolveCoinGeckoChainId.js';
import { useTokenCoin } from '#/hooks/useTokenCoin.js';

// The token hover card pulls in the recharts-backed SimplePriceChart. It only renders on
// hover (inside InteractiveTippy), so lazy-load it to keep recharts out of the feed's
// initial JS.
const TokenProfileCard = dynamic(
    () => import('#/components/Token/TokenProfileCard.js').then((m) => m.TokenProfileCard),
    { ssr: false },
);

export const SymbolTag = memo<Omit<MarkupLinkProps, 'post'>>(function SymbolTag({ title }) {
    const symbol = title?.startsWith('$') ? title.slice(1) : title;
    const [coin] = useTokenCoin(symbol);
    const [show, setShow] = useState(false);
    const isMedium = useIsMedium();
    const insideTippy = useTippyContext();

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
    const enabled = isMedium && show;

    const content = (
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
    );

    if (isMedium && !insideTippy) {
        return (
            <InteractiveTippy
                className="tippy-card symbol-tag-tippy !max-w-[415px]"
                placement="bottom"
                onShow={() => setShow(true)}
                onHidden={() => setShow(false)}
                delay={100}
                offset={[0, 0]}
                content={
                    enabled ? (
                        <TokenProfileCard
                            className="w-[415px] bg-primaryBottom p-2 text-main shadow-[0_8px_20px_0_rgba(0,0,0,0.04)]"
                            symbol={symbol}
                        />
                    ) : null
                }
            >
                {content}
            </InteractiveTippy>
        );
    }
    return content;
});
