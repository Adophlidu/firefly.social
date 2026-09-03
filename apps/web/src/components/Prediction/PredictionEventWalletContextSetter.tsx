'use client';

import { memo, useContext, useEffect } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { setContextualWalletPathGetter } from '#/helpers/contextualWalletPath.js';
import { getEventContextualWalletPath } from '#/helpers/prediction/eventContextualWalletPath.js';

/**
 * Registers (and on unmount unregisters) the event page's contextual Firefly Wallet deep-link
 * (FW-8151): the globally docked wallet reads it when its open icon is clicked. Reads the
 * provider's event — the react-query-refreshed event on non-sport pages, the live-price-overlaid
 * merged event on sport pages. Renders nothing.
 */
export const PredictionEventWalletContextSetter = memo(function PredictionEventWalletContextSetter() {
    const event = useContext(PredictionContext).event;

    useEffect(() => {
        if (!event) return;
        setContextualWalletPathGetter(() => getEventContextualWalletPath(event));
        // SPA navigation guarantees the outgoing page's cleanup runs before the incoming
        // page's registration, so the getter always belongs to the page on screen.
        return () => setContextualWalletPathGetter(undefined);
    }, [event]);

    return null;
});
