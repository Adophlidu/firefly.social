'use client';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactElement } from 'react';

interface BbbvInfoTooltipProps {
    /** The trigger; make it focusable so keyboard users get the tooltip too. */
    children: ReactElement;
    className?: string;
}

/** Explains "BBBV" (Buyback Base Value) on hover or focus of its child. */
export const BbbvInfoTooltip = memo(function BbbvInfoTooltip({ children, className }: BbbvInfoTooltipProps) {
    return (
        <Tooltip
            alwaysVisible
            placement="bottom"
            trigger="mouseenter focus"
            arrow={false}
            className={cn(
                '!max-w-[260px] !rounded-xl !bg-primaryBottom !text-main shadow-lg ring-1 ring-line',
                className,
            )}
            content={
                <span className="flex flex-col gap-1 p-3 text-left">
                    <span className="text-xs font-semibold leading-4 text-main">
                        <Trans>Buyback Base Value</Trans>
                    </span>
                    <span className="text-xs font-medium leading-4 text-second">
                        <Trans>
                            The value this collectible&apos;s buyback offer is calculated from. It is fixed when the set
                            is formed and does not change for the set&apos;s lifetime. It can be higher or lower than
                            the collectible&apos;s current FMV.
                        </Trans>
                    </span>
                </span>
            }
        >
            {children}
        </Tooltip>
    );
});
