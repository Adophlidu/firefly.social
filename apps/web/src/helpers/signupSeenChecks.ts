import type { SignupStep } from '@dimensiondev/enums';

const SIGNUP_SEEN_CHECKS_KEY = 'firefly:signup-seen-checks';

function getStorage() {
    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        return null;
    }
}

function readAll(): Record<string, SignupStep[]> {
    try {
        const raw = getStorage()?.getItem(SIGNUP_SEEN_CHECKS_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, SignupStep[]>) : {};
    } catch {
        return {};
    }
}

/** Optional signup checks (add email, connect accounts) this account has already been shown. */
export function getSignupSeenChecks(accountId: string): SignupStep[] {
    const steps = readAll()[accountId];
    return Array.isArray(steps) ? steps : [];
}

/** Kept in localStorage, unlike the per-flow progress, so a later sign-in does not ask again. */
export function markSignupCheckSeen(accountId: string, step: SignupStep) {
    const all = readAll();
    const steps = Array.isArray(all[accountId]) ? all[accountId] : [];
    if (steps.includes(step)) return;
    all[accountId] = [...steps, step];
    try {
        getStorage()?.setItem(SIGNUP_SEEN_CHECKS_KEY, JSON.stringify(all));
    } catch {
        // Storage full or blocked: the check is simply shown again next time.
    }
}
