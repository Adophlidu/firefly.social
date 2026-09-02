'use client';

import { PriceChartCard } from '@dimensiondev/ui/PriceChartCard';
import { memo } from 'react';

import { parsePriceChartPayload } from '#/priceChartSeries.js';

export interface ClientToolCardProps {
    name: string;
    payload: Record<string, unknown>;
}

export const ClientToolCard = memo(function ClientToolCard({ name, payload }: ClientToolCardProps) {
    if (name === '@firefly/price-chart') {
        const parsed = parsePriceChartPayload(payload);
        if (!parsed) return null;
        return (
            <PriceChartCard
                ticker={parsed.ticker}
                id={parsed.id}
                title={parsed.title}
                range={parsed.range}
            />
        );
    }

    return (
        <div className="border-line bg-lightBg my-4 w-full min-w-0 overflow-hidden rounded-2xl border">
            <div className="border-line text-main truncate border-b px-3 py-2 font-mono text-xs font-medium">
                {name}
            </div>
            <pre className="text-second !m-0 overflow-x-auto p-3 font-mono text-xs leading-5">
                {JSON.stringify(payload, null, 2)}
            </pre>
        </div>
    );
});
