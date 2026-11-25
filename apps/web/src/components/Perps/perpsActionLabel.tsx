import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

/** The action tag of a perps fill, by the activity feed's action value (`Open`, `Close`, `Increased`, `Reduced`, `Flip`). */
export function resolvePerpsActionLabel(action: string): ReactNode {
    switch (action) {
        case 'Open':
            return <Trans id="perps.feed.action.opened">Opened</Trans>;
        case 'Close':
            return <Trans id="perps.feed.action.closed">Closed</Trans>;
        case 'Increased':
            return <Trans id="perps.feed.action.increased">Increased</Trans>;
        case 'Reduced':
            return <Trans id="perps.feed.action.reduced">Reduced</Trans>;
        case 'Flip':
            return <Trans id="perps.feed.action.reversed">Reversed</Trans>;
        default:
            return action;
    }
}
