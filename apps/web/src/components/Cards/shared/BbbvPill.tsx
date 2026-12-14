'use client';

import { formatUsdCents } from '@dimensiondev/renaiss/formatUsdCents';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { BbbvInfoIcon } from '#/components/Cards/shared/BbbvInfoIcon.js';

interface BbbvPillProps {
    /** BBBV in US cents; `$--` when missing. */
    valueInCents: string | null | undefined;
    /** Appends the (i) that explains BBBV. */
    withInfo?: boolean;
    size?: 'sm' | 'md';
    className?: string;
}

/** `BBBV $325` pill. */
export const BbbvPill = memo(function BbbvPill({
    valueInCents,
    withInfo = false,
    size = 'sm',
    className,
}: BbbvPillProps) {
    const value = formatUsdCents(valueInCents);

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-black/[.04] font-semibold text-third ring-1 ring-black/25 dark:bg-white/[.04] dark:ring-white/25',
                size === 'md' ? 'px-3 py-1.5 text-sm leading-5' : 'px-3 py-1 text-xs leading-4',
                className,
            )}
        >
            {/* The design puts the (i) between the label and the value: `BBBV (i) $31`. */}
            <Trans>BBBV</Trans> {withInfo ? <BbbvInfoIcon size={size === 'md' ? 14 : 12} /> : null}
            <span className="font-mono tabular-nums text-main">{value}</span>
        </span>
    );
});
