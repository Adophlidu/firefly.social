import BronzeBadge from '@dimensiondev/assets/defiunited/bronze.svg';
import GoldBadge from '@dimensiondev/assets/defiunited/gold.svg';
import SilverBadge from '@dimensiondev/assets/defiunited/silver.svg';
import { DefiUnitedTier } from '@dimensiondev/enums';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import type { ReactNode, SVGAttributes } from 'react';

export interface DefiUnitedBadgeProps {
    tier: DefiUnitedTier;
    tooltipContent: ReactNode;
    className?: string;
}

const BADGE_SIZE = 15;

const badgeByTier: Record<DefiUnitedTier, React.FunctionComponent<SVGAttributes<SVGElement>>> = {
    [DefiUnitedTier.Bronze]: BronzeBadge,
    [DefiUnitedTier.Silver]: SilverBadge,
    [DefiUnitedTier.Gold]: GoldBadge,
};

export function DefiUnitedBadge({ tier, tooltipContent, className }: DefiUnitedBadgeProps) {
    const Icon = badgeByTier[tier];
    return (
        <Tooltip content={tooltipContent} placement="top">
            <Icon className={className} width={BADGE_SIZE} height={BADGE_SIZE} />
        </Tooltip>
    );
}
