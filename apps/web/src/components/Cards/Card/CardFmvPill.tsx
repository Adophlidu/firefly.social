'use client';

import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { formatUsdCents } from '@dimensiondev/renaiss/formatUsdCents';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

interface CardFmvPillProps {
    /** FMV in US cents; `$--` when missing. */
    valueInCents: string | null | undefined;
    className?: string;
}

/**
 * `FMV (i) $21`, styled like `BbbvPill`. The card detail payload has no BBBV yet, so the page falls
 * back to the fair market value until the backend adds it.
 */
export const CardFmvPill = memo(function CardFmvPill({ valueInCents, className }: CardFmvPillProps) {
    const { t } = useLingui();
    const value = formatUsdCents(valueInCents);

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-black/[.04] px-3 py-1 text-xs font-semibold leading-4 text-third ring-1 ring-black/25 dark:bg-white/[.04] dark:ring-white/25',
                className,
            )}
        >
            <Trans>
                FMV <span className="font-mono tabular-nums text-main">{value}</span>
            </Trans>
            <Tooltip placement="bottom" trigger="mouseenter focus" content={<Trans>Fair market value</Trans>}>
                <span
                    role="img"
                    tabIndex={0}
                    aria-label={t`What is FMV?`}
                    className="inline-flex shrink-0 cursor-help items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-main"
                >
                    <InfoCircleIcon width={12} height={12} />
                </span>
            </Tooltip>
        </span>
    );
});
