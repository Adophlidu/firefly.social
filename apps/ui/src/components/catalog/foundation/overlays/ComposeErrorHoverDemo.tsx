'use client';

import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { memo } from 'react';

export const ComposeErrorHoverDemo = memo(function ComposeErrorHoverDemo() {
    return (
        <p className="text-sm leading-6">
            Hover{' '}
            <EntityHoverCard
                content={
                    <div className="flex flex-col rounded-lg bg-tooltipBg px-3 py-1">
                        <div className="flex gap-x-1">
                            <span className="text-primaryBottom">Farcaster</span>
                            <span className="text-commonDanger">1 / 3</span>
                        </div>
                        <div className="flex gap-x-1">
                            <span className="text-primaryBottom">Lens</span>
                            <span className="text-commonDanger">2 / 3</span>
                        </div>
                    </div>
                }
            >
                <span className="cursor-pointer font-bold text-danger">Retry</span>
            </EntityHoverCard>
            .
        </p>
    );
});
