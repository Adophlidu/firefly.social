'use client';

import EthCircleIcon from '@dimensiondev/assets/eth-circle.svg';
import { fetchPriceChartSeries, PriceChartCard, type PriceRecord } from '@dimensiondev/ui/PriceChartCard';
import { SimplePriceChart } from '@dimensiondev/ui/SimplePriceChart';
import { memo, useEffect, useState } from 'react';

const ETH_ICON = <EthCircleIcon width={32} height={32} className="size-8 shrink-0" />;

export const PriceChartCardDemo = memo(function PriceChartCardDemo() {
    return (
        <div className="w-full max-w-lg">
            <PriceChartCard ticker="ETH" id="ethereum" title="Ethereum" range="7d" icon={ETH_ICON} />
        </div>
    );
});

export const PriceChartCardDownDemo = memo(function PriceChartCardDownDemo() {
    return (
        <div className="w-full max-w-lg">
            <PriceChartCard
                ticker="BTC"
                id="bitcoin"
                title="Bitcoin"
                range="7d"
                icon={
                    <span className="inline-flex size-8 items-center justify-center rounded-full bg-bg text-xs font-bold text-main">
                        BTC
                    </span>
                }
            />
        </div>
    );
});

export const PriceChartCardPendingDemo = memo(function PriceChartCardPendingDemo() {
    return (
        <div className="w-full max-w-lg">
            <PriceChartCard
                ticker="ETH"
                title="Ethereum"
                price="-"
                records={[]}
                range="7d"
                pending
                icon={ETH_ICON}
            />
        </div>
    );
});

export const PriceChartCardEmptyDemo = memo(function PriceChartCardEmptyDemo() {
    return (
        <div className="w-full max-w-lg">
            <PriceChartCard ticker="ETH" title="Ethereum" price="-" records={[]} range="7d" icon={ETH_ICON} />
        </div>
    );
});

export const SimplePriceChartDemo = memo(function SimplePriceChartDemo() {
    const [records, setRecords] = useState<PriceRecord[]>([]);

    useEffect(() => {
        const controller = new AbortController();
        void fetchPriceChartSeries('ethereum', '24h', controller.signal).then(setRecords, () => {
            setRecords([]);
        });
        return () => {
            controller.abort();
        };
    }, []);

    return (
        <div className="h-10 w-[170px]">
            <SimplePriceChart records={records} variant="line" className="size-full" />
        </div>
    );
});
