import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import InfiniteIcon from '#/components/Cards/icons/infinite.svg';
import LimitedIcon from '#/components/Cards/icons/limited.svg';

export type CardsPackType = 'infinite' | 'limited';

/**
 * The `Infinite` / `Limited` filter stays hidden until owned cards carry a pack type: the
 * `users/:safe/cards` route has none yet (FW-8222 Q4, backend follow-up). Flip it once they do.
 */
export const CARDS_PACK_TYPE_FILTERS_ENABLED = false;

interface Props {
    value: CardsPackType;
    onChange: (value: CardsPackType) => void;
    className?: string;
}

/** The Collections filter chips (Figma 1239:36756 / 1298:29507). */
export const CardsPackTypeChips = memo(function CardsPackTypeChips({ value, onChange, className }: Props) {
    const chips = [
        { value: 'infinite' as const, label: <Trans>Infinite</Trans>, Icon: InfiniteIcon },
        { value: 'limited' as const, label: <Trans>Limited</Trans>, Icon: LimitedIcon },
    ];

    return (
        <div className={cn('flex items-center gap-2', className)}>
            {chips.map(({ value: chip, label, Icon }) => (
                <button
                    key={chip}
                    type="button"
                    aria-pressed={value === chip}
                    className={cn(
                        'inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold leading-4 duration-100',
                        value === chip
                            ? 'bg-ui-v2-surface-neutral text-ui-v2-text-inverse'
                            : 'bg-ui-v2-surface-base text-ui-v2-text-secondary',
                    )}
                    onClick={() => onChange(chip)}
                >
                    <Icon width={16} height={16} aria-hidden />
                    {label}
                </button>
            ))}
        </div>
    );
});
