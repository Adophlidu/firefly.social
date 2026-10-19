'use client';

import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { memo } from 'react';

export const ComposeErrorHoverDemo = memo(function ComposeErrorHoverDemo() {
    return (
        <p className="text-sm leading-6">
            Hover{' '}
            <EntityHoverCard
                content={
                    <div className="flex flex-col gap-1 rounded-lg bg-lightBg px-3 py-2">
                        <div className="flex gap-x-1 text-xs">
                            <span>Farcaster</span>
                            <span className="text-danger">1 / 3</span>
                        </div>
                        <div className="flex gap-x-1 text-xs">
                            <span>Lens</span>
                            <span className="text-danger">2 / 3</span>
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
