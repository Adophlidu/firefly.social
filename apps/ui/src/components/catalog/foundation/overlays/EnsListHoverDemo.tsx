'use client';

import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { memo } from 'react';

const NAMES = ['vitalik.eth', 'vb.eth', 'vbuterin.eth'];

export const EnsListHoverDemo = memo(function EnsListHoverDemo() {
    return (
        <p className="text-sm leading-6">
            Hover{' '}
            <EntityHoverCard
                maxWidth={304}
                content={
                    <div className="flex max-w-[280px] flex-wrap gap-x-3 rounded-2xl border border-secondaryLine bg-primaryBottom p-3 text-main">
                        {NAMES.map((name) => (
                            <span key={name} className="text-[10px] font-bold leading-4">
                                {name}
                            </span>
                        ))}
                    </div>
                }
            >
                <span className="cursor-pointer font-bold text-highlight">ENS</span>
            </EntityHoverCard>
            .
        </p>
    );
});
