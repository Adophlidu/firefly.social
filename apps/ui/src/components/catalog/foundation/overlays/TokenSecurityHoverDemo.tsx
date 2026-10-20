'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { memo } from 'react';

export const TokenSecurityHoverDemo = memo(function TokenSecurityHoverDemo() {
    return (
        <p className="text-sm leading-6">
            Hover{' '}
            <EntityHoverCard
                content={
                    <div className="w-[320px] rounded-lg border border-secondaryLine bg-primaryBottom p-4">
                        <div className="font-bold text-danger">Honeypot</div>
                        <p className="mt-1 text-sm text-second">This token cannot be sold.</p>
                    </div>
                }
            >
                <span className="inline-flex cursor-pointer items-center gap-1 font-bold text-danger">
                    <AlertCircleIcon variant="filled" width={16} height={16} />
                    Risk
                </span>
            </EntityHoverCard>
            .
        </p>
    );
});
