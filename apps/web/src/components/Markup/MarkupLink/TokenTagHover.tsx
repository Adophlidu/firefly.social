'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { InteractiveTippy } from '@dimensiondev/ui/InteractiveTippy';
import { useTippyContext } from '@dimensiondev/ui/TippyContext';
import { memo, type ReactElement, useState } from 'react';

import { dynamic } from '#/esm/dynamic.js';

// The token hover card pulls in the recharts-backed SimplePriceChart. It only renders on
// hover (inside InteractiveTippy), so lazy-load it to keep recharts out of the feed's
// initial JS.
const TokenProfileCard = dynamic(
    () => import('#/components/Token/TokenProfileCard.js').then((m) => m.TokenProfileCard),
    { ssr: false },
);

/** Wraps a token tag link with the hover token profile card (desktop, outside a tippy). */
export const TokenTagHover = memo<{ symbol: string; children: ReactElement }>(function TokenTagHover({
    symbol,
    children,
}) {
    const [show, setShow] = useState(false);
    const isMedium = useIsMedium();
    const insideTippy = useTippyContext();

    if (!isMedium || insideTippy) return <>{children}</>;
    return (
        <InteractiveTippy
            className="tippy-card symbol-tag-tippy !max-w-[415px]"
            placement="bottom"
            onShow={() => setShow(true)}
            onHidden={() => setShow(false)}
            delay={100}
            offset={[0, 0]}
            content={
                show ? (
                    <TokenProfileCard
                        className="w-[415px] bg-primaryBottom p-4 text-main shadow-[0_8px_20px_0_rgba(0,0,0,0.04)]"
                        symbol={symbol}
                    />
                ) : null
            }
        >
            {children}
        </InteractiveTippy>
    );
});
