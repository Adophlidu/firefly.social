import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { Button, type ButtonProps } from '#/components/Button.js';
import { RestrictedRegionTooltip } from '#/components/Geoblock/RestrictedRegionTooltip.js';

interface RestrictedRegionButtonProps {
    className?: string;
    variant?: ButtonProps['variant'];
    size?: ButtonProps['size'];
}

export const RestrictedRegionButton = memo(function RestrictedRegionButton({
    className,
    variant = 'primary',
    size = 'lg',
}: RestrictedRegionButtonProps) {
    const label: ReactNode = <Trans>Restricted Region</Trans>;

    return (
        <RestrictedRegionTooltip>
            <Button variant={variant} size={size} className={className} disabled>
                {label}
            </Button>
        </RestrictedRegionTooltip>
    );
});
