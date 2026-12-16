'use client';

import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { t } from '@lingui/core/macro';
import { memo, useMemo } from 'react';

import { usePerpsWeeklyRecapNudge } from '#/components/Perps/hooks/usePerpsWeeklyRecapNudge.js';
import { openPerpsWeeklyRecapModal } from '#/controllers/openPerpsWeeklyRecapModal.js';
import { buildPerpsWeeklyRecap, type PerpsRecapFill } from '#/helpers/perps/buildPerpsWeeklyRecap.js';

interface Props {
    address: string;
    /** The fills the account panel already loaded; they decide whether this week has anything to recap. */
    fills?: readonly PerpsRecapFill[];
}

/**
 * The "Weekly recap" entry at the end of the account tab row, and the once-a-week nudge. The
 * nudge reads the fills the panel already has, so it adds no request of its own.
 */
export const PerpsWeeklyRecapButton = memo(function PerpsWeeklyRecapButton({ address, fills }: Props) {
    const hasClosedTrades = useMemo(
        () => !!fills?.length && buildPerpsWeeklyRecap({ fills, now: Date.now() }) !== null,
        [fills],
    );
    usePerpsWeeklyRecapNudge(address, hasClosedTrades);

    return (
        <div className="flex h-10 shrink-0 items-center border-b border-line px-2 max-lg:h-auto max-lg:self-stretch">
            <IconButton
                icon={ChartBarIcon}
                label={t`Weekly recap`}
                size="sm"
                className="[@media(pointer:coarse)]:size-9"
                data-testid="perps-weekly-recap"
                onClick={() => openPerpsWeeklyRecapModal({ address })}
            />
        </div>
    );
});
