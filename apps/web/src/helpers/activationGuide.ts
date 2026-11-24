import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

export type ActivationGuideStep = 'engage' | 'prediction';

export interface ActivationGuideState {
    engage: boolean;
    prediction: boolean;
    /** The visitor closed the card; it never comes back for this account. */
    dismissed: boolean;
    /** When signup seeded the guide; the completion event measures activation from here. */
    seededAt: number;
}

const ACTIVATION_GUIDE_KEY = 'firefly:activation-guide';
const ACTIVATION_GUIDE_EXPOSED_KEY = 'firefly:activation-guide-exposed';

const listeners = new Set<() => void>();
let revision = 0;

function getStorage(session = false) {
    try {
        if (typeof window === 'undefined') return null;
        return session ? window.sessionStorage : window.localStorage;
    } catch {
        return null;
    }
}

function readAll(): Record<string, ActivationGuideState> {
    try {
        const raw = getStorage()?.getItem(ACTIVATION_GUIDE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, ActivationGuideState>) : {};
    } catch {
        return {};
    }
}

function writeAll(all: Record<string, ActivationGuideState>) {
    try {
        getStorage()?.setItem(ACTIVATION_GUIDE_KEY, JSON.stringify(all));
    } catch {
        // Storage full or blocked: the guide simply starts over next visit.
    }

    revision += 1;
    listeners.forEach((listener) => listener());
}

/**
 * Seeds the first-session activation guide (#11610). Called once when signup completes for an
 * account this browser just created; every other visitor is never seeded and never sees the card.
 * A no-op while the guide is switched off (`FEATURE_FLAGS.activationGuide`): no account becomes
 * eligible, so neither the card nor its events have anything to report.
 */
export function seedActivationGuide(accountId: string) {
    if (!FEATURE_FLAGS.activationGuide) return;
    const all = readAll();
    if (all[accountId]) return;
    all[accountId] = { engage: false, prediction: false, dismissed: false, seededAt: Date.now() };
    writeAll(all);
}

/** The guide state of one account, or null when it was never seeded (an old or foreign account). */
export function getActivationGuideState(accountId: string): ActivationGuideState | null {
    return readAll()[accountId] ?? null;
}

/**
 * Whether the card should render: the guide is switched on, seeded, not dismissed, and at least one
 * step still open.
 */
export function isActivationGuideVisible(accountId: string) {
    if (!FEATURE_FLAGS.activationGuide) return false;
    const state = getActivationGuideState(accountId);
    return !!state && !state.dismissed && !(state.engage && state.prediction);
}

/**
 * Marks one step done. Never un-marks (an unlike does not undo the step) and returns null when
 * the account has no guide, so stray calls from other sessions change nothing.
 */
export function markActivationGuideStep(accountId: string, step: ActivationGuideStep) {
    const all = readAll();
    const state = all[accountId];
    if (!state || state[step]) return state ?? null;
    const next = { ...state, [step]: true };
    all[accountId] = next;
    writeAll(all);
    return next;
}

/** The visitor closed the card; the guide stays hidden for this account from now on. */
export function dismissActivationGuide(accountId: string) {
    const all = readAll();
    const state = all[accountId];
    if (!state || state.dismissed) return;
    all[accountId] = { ...state, dismissed: true };
    writeAll(all);
}

/** Subscription for `useSyncExternalStore`: every write bumps the snapshot. */
export function subscribeActivationGuide(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function getActivationGuideRevision() {
    return revision;
}

function readExposed(): Record<string, boolean> {
    try {
        const raw = getStorage(true)?.getItem(ACTIVATION_GUIDE_EXPOSED_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
    } catch {
        return {};
    }
}

/** The expose event is reported at most once per browser session and account. */
export function markActivationGuideExposed(accountId: string) {
    const all = readExposed();
    if (all[accountId]) return;

    all[accountId] = true;

    try {
        getStorage(true)?.setItem(ACTIVATION_GUIDE_EXPOSED_KEY, JSON.stringify(all));
    } catch {
        // Blocked session storage: the expose event may repeat this session. Acceptable.
    }
}

export function wasActivationGuideExposed(accountId: string) {
    return readExposed()[accountId] === true;
}
