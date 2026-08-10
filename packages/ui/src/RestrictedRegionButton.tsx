import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils';
import type { ReactNode } from 'react';
import { memo } from 'react';

export interface RestrictedRegionButtonProps {
    className?: string;
    tooltipContent: ReactNode;
    children: ReactNode;
}

export const RestrictedRegionButton = memo<RestrictedRegionButtonProps>(function RestrictedRegionButton({
    className,
    tooltipContent,
    children,
}) {
    return (
        <Tooltip content={tooltipContent}>
            <ClickableButton
                className={classNames(
                    'text-second cursor-not-allowed rounded-lg bg-[var(--color-bg03)] px-4 py-2 text-sm leading-6 font-bold',
                    className,
                )}
                disabled
                type="button"
            >
                {children}
            </ClickableButton>
        </Tooltip>
    );
});
