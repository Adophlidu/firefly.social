'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import {
    PredictionPortfolioCard,
    type PredictionPortfolioCardLinkProps,
} from '@dimensiondev/ui/PredictionPortfolioCard';
import { memo } from 'react';

/** A plain anchor standing in for the app's Next.js link shim. */
function DemoLink({ children, ...props }: PredictionPortfolioCardLinkProps) {
    return <a {...props}>{children}</a>;
}

export const PredictionPortfolioCardDemo = memo(function PredictionPortfolioCardDemo() {
    return (
        <div className="flex w-full max-w-[520px] flex-col gap-4">
            <PredictionPortfolioCard
                platform={PredictionPlatform.Polymarket}
                platformName="pepe-whale"
                proxyAddress="0x1d3f9a2b7c5e4d6a8b0c2e1f3a4d5c6b7e8f9a0b"
                proxyLabel="0x1d3f…9a0b"
                portfolio="$12,480.55"
                pnl="+$3,410.20"
                href="#"
                LinkComponent={DemoLink}
            />
            <PredictionPortfolioCard
                platform={PredictionPlatform.Polymarket}
                platformName="rekt.eth"
                proxyAddress="0xaa11bb22cc33dd44ee55ff66aa77bb88cc99dd00"
                proxyLabel="0xaa11…dd00"
                portfolio="$842.00"
                pnl="-$126.40"
                pnlNegative
                href="#"
                LinkComponent={DemoLink}
            />
        </div>
    );
});
