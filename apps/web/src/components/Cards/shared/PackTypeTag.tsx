'use client';

import { getPackTypeLabel } from '@dimensiondev/renaiss/getPackTypeLabel';
import type { CardPackType } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface PackTypeTagProps {
    packType: CardPackType | (string & {});
    className?: string;
}

function InfinityIcon() {
    return (
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
                d="M12 12c-1.8-2.4-3.6-4-5.5-4a4 4 0 1 0 0 8c1.9 0 3.7-1.6 5.5-4Zm0 0c1.8 2.4 3.6 4 5.5 4a4 4 0 1 0 0-8c-1.9 0-3.7 1.6-5.5 4Z"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function BoltIcon() {
    return (
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
                d="M13 2 4.5 13.2a.5.5 0 0 0 .4.8H11l-1 8 8.5-11.2a.5.5 0 0 0-.4-.8H12l1-8Z"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinejoin="round"
            />
        </svg>
    );
}

/** `∞ Infinite` / `⚡ Limited` pack type pill. */
export const PackTypeTag = memo(function PackTypeTag({ packType, className }: PackTypeTagProps) {
    const limited = getPackTypeLabel(packType) === 'limited';

    return (
        <span
            className={cn(
                'inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-line bg-primaryBottom px-2.5 text-xs font-medium leading-4 text-main',
                className,
            )}
        >
            {limited ? <BoltIcon /> : <InfinityIcon />}
            {limited ? <Trans>Limited</Trans> : <Trans>Infinite</Trans>}
        </span>
    );
});
