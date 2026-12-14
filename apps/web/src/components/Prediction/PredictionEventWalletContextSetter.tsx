'use client';

import { memo, useContext, useEffect, useRef } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { setContextualWalletPathGetter } from '#/helpers/contextualWalletPath.js';
import { getEventContextualWalletPath } from '#/helpers/prediction/eventContextualWalletPath.js';
import { markWalletOpenedByPredictionDetail } from '#/helpers/predictionEventWalletPanel.js';
import { DOCK_ATTACH_MIN_WIDTH } from '#/helpers/resolveDockLayout.js';
import { useOpenFireflyWalletWhenReady } from '#/hooks/useOpenFireflyWalletWhenReady.js';
import { useDockStore } from '#/store/useDockStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

const PREDICTION_ATTACH_MEDIA_QUERY = `(min-width: ${DOCK_ATTACH_MIN_WIDTH}px)`;

/**
 * Registers (and on unmount unregisters) the event page's contextual Firefly Wallet deep-link
 * (FW-8151), and on wide desktop screens (`>= 1280px`) defaults Firefly Wallet open in attached
 * mode to the current market's trade page (replacing the standard right `<aside>`). Reads the
 * provider's event — the react-query-refreshed event on non-sport pages, the live-price-overlaid
 * merged event on sport pages. Renders nothing.
 */
export const PredictionEventWalletContextSetter = memo(function PredictionEventWalletContextSetter() {
    const event = useContext(PredictionContext).event;
    const isWalletAvailable = useDockStore.use.availableSlots().wallet;
    const openFireflyWalletWhenReady = useOpenFireflyWalletWhenReady();

    const eventRef = useRef(event);
    eventRef.current = event;
    const autoOpenedKeyRef = useRef<string | null>(null);
    const eventKey = event ? event.slug || event.id : null;

    useEffect(() => {
        if (!event) return;
        setContextualWalletPathGetter(() => getEventContextualWalletPath(event));
        // SPA navigation guarantees the outgoing page's cleanup runs before the incoming
        // page's registration, so the getter always belongs to the page on screen.
        return () => setContextualWalletPathGetter(undefined);
    }, [event]);

    useEffect(() => {
        if (!eventKey || !isWalletAvailable) return;
        if (autoOpenedKeyRef.current === eventKey) return;
        if (!window.matchMedia(PREDICTION_ATTACH_MEDIA_QUERY).matches) return;

        const currentEvent = eventRef.current;
        if (!currentEvent) return;

        autoOpenedKeyRef.current = eventKey;
        const path = getEventContextualWalletPath(currentEvent);
        if (!useGlobalState.getState().fireflyWalletIsOpen) {
            markWalletOpenedByPredictionDetail(true);
        }
        void openFireflyWalletWhenReady(path);
    }, [eventKey, isWalletAvailable, openFireflyWalletWhenReady]);

    return null;
});
