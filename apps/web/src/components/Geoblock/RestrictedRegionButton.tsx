'use client';

import { RestrictedRegionButton as GenericRestrictedRegionButton } from '@dimensiondev/ui/RestrictedRegionButton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface RestrictedRegionButtonProps {
    className?: string;
}

export const RestrictedRegionButton = memo<RestrictedRegionButtonProps>(function RestrictedRegionButton({ className }) {
    return (
        <GenericRestrictedRegionButton
            className={className}
            tooltipContent={<Trans>This feature is currently unavailable in your region.</Trans>}
        >
            <Trans>Restricted Region</Trans>
        </GenericRestrictedRegionButton>
    );
});
