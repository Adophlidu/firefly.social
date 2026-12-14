'use client';

import { memo, useEffect, useState } from 'react';

import { CARDS_DISCLAIMER_STORAGE_KEY } from '#/constants/cards.js';
import { closeCardsDisclaimerModal, openCardsDisclaimerModal } from '#/controllers/openCardsDisclaimerModal.js';
import { isCardsRestrictedLocation } from '#/helpers/cards/isCardsRestrictedLocation.js';
import { useVisitorGeo } from '#/hooks/cards/useVisitorGeo.js';

export interface CardsDisclaimerGateProps {
    /** The pack being viewed; the gate re-checks when it changes. */
    slug: string;
}

function isAcknowledged() {
    try {
        return localStorage.getItem(CARDS_DISCLAIMER_STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

function acknowledge() {
    try {
        localStorage.setItem(CARDS_DISCLAIMER_STORAGE_KEY, '1');
    } catch {
        // Storage can be blocked; the disclaimer then shows again next time.
    }
}

// The modal lives in the deferred AppModals cluster, so an open is queued until the cluster
// mounts. A second dispatch in that window (effect re-run, strict-mode remount) would queue a
// second open and the dialog would need two closes; share the in-flight request instead.
let pendingDisclaimer: Promise<boolean> | null = null;

function requestDisclaimer() {
    if (!pendingDisclaimer) {
        pendingDisclaimer = openCardsDisclaimerModal().finally(() => {
            pendingDisclaimer = null;
        });
    }
    return pendingDisclaimer;
}

/**
 * Shows the informational Legal Disclaimer on a pack page to visitors from a restricted (or
 * unknown) location, until it is acknowledged on this device. It never blocks: dismissing it
 * (X, backdrop, Escape) only closes it, and it shows again on the next visit.
 */
export const CardsDisclaimerGate = memo(function CardsDisclaimerGate({ slug }: CardsDisclaimerGateProps) {
    // Read storage after mount only: the server render has no localStorage.
    const [acknowledged, setAcknowledged] = useState<boolean | null>(null);
    useEffect(() => setAcknowledged(isAcknowledged()), [slug]);

    const { data: geo } = useVisitorGeo(acknowledged === false);
    const restricted = geo ? isCardsRestrictedLocation(geo) : false;

    useEffect(() => {
        if (!restricted || isAcknowledged()) return;

        void requestDisclaimer().then((accepted) => {
            if (accepted) acknowledge();
        });
        return () => {
            // Leaving the pack page must not leave the modal behind.
            if (pendingDisclaimer) closeCardsDisclaimerModal(null);
        };
    }, [slug, restricted]);

    return null;
});
