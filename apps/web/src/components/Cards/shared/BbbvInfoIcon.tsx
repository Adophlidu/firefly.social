'use client';

import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { BbbvInfoTooltip } from '#/components/Cards/shared/BbbvInfoTooltip.js';

interface BbbvInfoIconProps {
    size?: number;
    className?: string;
}

/** The focusable (i) next to "BBBV"; clicks do not reach an enclosing link. */
export const BbbvInfoIcon = memo(function BbbvInfoIcon({ size = 12, className }: BbbvInfoIconProps) {
    const { t } = useLingui();

    return (
        <BbbvInfoTooltip>
            <span
                role="img"
                tabIndex={0}
                aria-label={t`What is BBBV?`}
                className={cn(
                    'pointer-events-auto relative z-10 inline-flex shrink-0 cursor-help items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-main',
                    className,
                )}
                onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                }}
            >
                <InfoCircleIcon width={size} height={size} />
            </span>
        </BbbvInfoTooltip>
    );
});
