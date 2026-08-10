'use client';

import {
    DefiUnitedBadge as GenericDefiUnitedBadge,
    type DefiUnitedBadgeProps as GenericDefiUnitedBadgeProps,
} from '@dimensiondev/ui/DefiUnitedBadge';
import { Trans } from '@lingui/react/macro';

interface DefiUnitedBadgeProps extends Omit<GenericDefiUnitedBadgeProps, 'tooltipContent'> {
    symbol?: string;
    amount?: string;
}

export function DefiUnitedBadge({ symbol, amount, ...rest }: DefiUnitedBadgeProps) {
    const formattedAmount = amount ? parseFloat(amount).toString() : undefined;
    const tooltipContent =
        formattedAmount && symbol ? (
            <Trans>
                Donated {formattedAmount} {symbol} to DeFiUnited
            </Trans>
        ) : (
            <Trans>DeFiUnited Supporter</Trans>
        );
    return <GenericDefiUnitedBadge {...rest} tooltipContent={tooltipContent} />;
}
