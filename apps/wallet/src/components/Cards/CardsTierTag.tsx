import { getTierColor } from '@dimensiondev/renaiss/getTierColor';
import { normalizeTier } from '@dimensiondev/renaiss/normalizeTier';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { capitalize } from 'lodash-es';
import { memo } from 'react';

const FIRST_COLOR = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/i;

/** A solid colour for the label; gradient palettes (Legendary) use their first stop. */
function toTextColor(background: string) {
    if (!background.includes('gradient')) return background;
    return background.match(FIRST_COLOR)?.[0] ?? 'currentColor';
}

interface Props {
    tier: string | null | undefined;
    className?: string;
}

/** The tier row of a Cards cell (Figma 1183:56771): a 10 px dot and `B-Tier` in the tier colour. */
export const CardsTierTag = memo(function CardsTierTag({ tier, className }: Props) {
    const normalized = normalizeTier(tier);
    if (!normalized) return null;

    const { background } = getTierColor(normalized);
    // Single letters read `B-Tier`; named tiers (`Legendary`, `Top`) read as their name.
    const name = normalized.length === 1 ? normalized : capitalize(normalized);

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold leading-3',
                className,
            )}
            style={{ color: toTextColor(background) }}
        >
            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background }} />
            {normalized.length === 1 ? <Trans>{name}-Tier</Trans> : name}
        </span>
    );
});
