'use client';

import { fetchPriceChartSeries, PriceChartCard, type PriceRecord } from '@dimensiondev/ui/PriceChartCard';
import { SimplePriceChart } from '@dimensiondev/ui/SimplePriceChart';
import { memo, useEffect, useState } from 'react';

export const PriceChartCardDemo = memo(function PriceChartCardDemo() {
    return (
        <div className="w-full max-w-lg">
            <PriceChartCard ticker="ETH" id="ethereum" title="Ethereum" range="7d" />
        </div>
    );
});

export const PriceChartCardDownDemo = memo(function PriceChartCardDownDemo() {
    return (
        <div className="w-full max-w-lg">
            <PriceChartCard ticker="BTC" id="bitcoin" title="Bitcoin" range="7d" />
        </div>
    );
});

export const PriceChartCardPendingDemo = memo(function PriceChartCardPendingDemo() {
    return (
        <div className="w-full max-w-lg">
            <PriceChartCard ticker="ETH" id="ethereum" title="Ethereum" price="-" records={[]} range="7d" pending />
        </div>
    );
});

export const PriceChartCardEmptyDemo = memo(function PriceChartCardEmptyDemo() {
    return (
        <div className="w-full max-w-lg">
            <PriceChartCard ticker="ETH" id="ethereum" title="Ethereum" price="-" records={[]} range="7d" />
        </div>
    );
});

export const PriceChartCardErrorDemo = memo(function PriceChartCardErrorDemo() {
    // An unsupported CoinGecko id: the series request rejects and the card shows its error state.
    return (
        <div className="w-full max-w-lg">
            <PriceChartCard ticker="FOO" id="unsupported-token-demo" title="Unsupported token" range="7d" />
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
