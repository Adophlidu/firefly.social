'use client';

import { getTierColor } from '@dimensiondev/renaiss/getTierColor';
import { normalizeTier } from '@dimensiondev/renaiss/normalizeTier';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { capitalize } from 'lodash-es';
import { memo } from 'react';

interface TierBadgeProps {
    tier: string | null | undefined;
    /** `chip`: filled pill in the tier color; `dot`: colored dot + label. */
    variant?: 'chip' | 'dot';
    className?: string;
}

/** `Tier S` for single-letter tiers, the title-cased name otherwise (`Legendary`, `Top`). */
function TierLabel({ tier }: { tier: string }) {
    const name = tier.length === 1 ? tier : capitalize(tier);
    return tier.length === 1 ? <Trans>Tier {name}</Trans> : <>{name}</>;
}

export const TierBadge = memo(function TierBadge({ tier, variant = 'chip', className }: TierBadgeProps) {
    const normalized = normalizeTier(tier);
    if (!normalized) return null;

    const palette = getTierColor(normalized);

    if (variant === 'dot') {
        return (
            <span
                className={cn(
                    'inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-main',
                    className,
                )}
            >
                <span className="size-2 shrink-0 rounded-full" style={{ background: palette.background }} />
                <TierLabel tier={normalized} />
            </span>
        );
    }

    return (
        <span
            className={cn(
                'inline-flex items-center whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-semibold leading-5',
                className,
            )}
            style={{ background: palette.background, color: palette.foreground }}
        >
            <TierLabel tier={normalized} />
        </span>
    );
});
