import { bom } from '@dimensiondev/utils/bom';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';

import type { BetEventQuery } from '#/helpers/createBetEventPath.js';

const PENDING_PREDICTION_KEY = 'firefly:pending-prediction';
/** A sign-in that takes longer than this no longer reopens the order form. New accounts go through OTP and a profile. */
const PENDING_PREDICTION_TTL = 30 * 60 * 1000;

interface PendingPrediction {
    slug: string;
    options: BetEventQuery;
    pathname: string;
    createdAt: number;
}

function getStorage() {
    try {
        return typeof window === 'undefined' ? null : window.sessionStorage;
    } catch {
        return null;
    }
}

function clearPendingPrediction(storage: Storage) {
    storage.removeItem(PENDING_PREDICTION_KEY);
}

/**
 * Remembers a Buy clicked while signed out. Kept in sessionStorage because signing in
 * may leave the page (the signup flow returns through `?next=`).
 */
export function savePendingPrediction(slug: string, options: BetEventQuery, now = Date.now()) {
    if (!bom.location) return;
    const pending: PendingPrediction = {
        slug,
        options,
        pathname: stripLocalePathname(bom.location.pathname),
        createdAt: now,
    };
    try {
        getStorage()?.setItem(PENDING_PREDICTION_KEY, JSON.stringify(pending));
    } catch {
        // Storage full or blocked: the visitor just clicks Buy again after signing in.
    }
}

/**
 * Returns, and clears, a fresh pending Buy made on this page. A Buy from another page stays put:
 * the visitor is still mid sign-in, or browsed on, and should not see the wallet open by itself.
 */
export function consumePendingPrediction(pathname: string, now = Date.now()) {
    const storage = getStorage();
    if (!storage) return null;
    try {
        const raw = storage.getItem(PENDING_PREDICTION_KEY);
        if (!raw) return null;
        const pending = JSON.parse(raw) as Partial<PendingPrediction>;
        const expired = typeof pending.createdAt !== 'number' || now - pending.createdAt > PENDING_PREDICTION_TTL;
        if (expired || !pending.slug) {
            clearPendingPrediction(storage);
            return null;
        }
        if (pending.pathname !== stripLocalePathname(pathname)) return null;
        clearPendingPrediction(storage);
        return { slug: pending.slug, options: pending.options ?? {} };
    } catch {
        return null;
    }
}
