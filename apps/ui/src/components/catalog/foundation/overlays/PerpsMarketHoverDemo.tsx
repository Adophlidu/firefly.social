'use client';

import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { memo } from 'react';

export const PerpsMarketHoverDemo = memo(function PerpsMarketHoverDemo() {
    return (
        <p className="text-sm leading-6">
            Hover{' '}
            <EntityHoverCard
                maxWidth={360}
                content={
                    <div className="w-[320px] rounded-xl border border-secondaryLine bg-primaryBottom p-4 text-main">
                        <h2 className="text-base font-bold leading-6">Bitcoin</h2>
                        <p className="mt-2 text-sm leading-[22px] text-second">
                            The first decentralized cryptocurrency.
                        </p>
                        <p className="mt-3 text-xs leading-4 text-third">Data source Hyperliquid</p>
                    </div>
                }
            >
                <span className="cursor-pointer font-bold text-highlight">BTC</span>
            </EntityHoverCard>
            .
        </p>
    );
});
