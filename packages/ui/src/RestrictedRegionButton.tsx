import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export interface RestrictedRegionButtonProps {
    className?: string;
}

export const RestrictedRegionButton = memo<RestrictedRegionButtonProps>(function RestrictedRegionButton({ className }) {
    return (
        <Tooltip content={<Trans>This feature is currently unavailable in your region.</Trans>}>
            <ClickableButton
                className={classNames(
                    'text-second cursor-not-allowed rounded-lg bg-[var(--color-bg03)] px-4 py-2 text-sm font-bold leading-6',
                    className,
                )}
                disabled
                type="button"
            >
                <Trans>Restricted Region</Trans>
            </ClickableButton>
        </Tooltip>
    );
});
