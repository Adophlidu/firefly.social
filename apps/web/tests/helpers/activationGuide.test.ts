import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    dismissActivationGuide,
    getActivationGuideRevision,
    getActivationGuideState,
    isActivationGuideVisible,
    markActivationGuideExposed,
    markActivationGuideStep,
    seedActivationGuide,
    subscribeActivationGuide,
    wasActivationGuideExposed,
} from '#/helpers/activationGuide.js';

const { flagState } = vi.hoisted(() => ({ flagState: { activationGuide: true } }));

vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: flagState }));

function createStorage() {
    const map = new Map<string, string>();
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
    };
}

function stubWindow() {
    vi.stubGlobal('window', { localStorage: createStorage(), sessionStorage: createStorage() });
}

describe('activation guide storage', () => {
    beforeEach(() => {
        stubWindow();
        flagState.activationGuide = true;
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('seeds only seeded accounts as visible, unseeded ones never see the card', () => {
        seedActivationGuide('new');

        expect(isActivationGuideVisible('new')).toBe(true);
        // a returning account on the same browser was never seeded
        expect(getActivationGuideState('old')).toBeNull();
        expect(isActivationGuideVisible('old')).toBe(false);
    });

    it('seeding twice keeps the original seededAt', () => {
        seedActivationGuide('a');
        const first = getActivationGuideState('a');
        seedActivationGuide('a');
        expect(getActivationGuideState('a')).toEqual(first);
    });

    it('marks a step done, never un-marks, and hides the card only when both steps are done', () => {
        seedActivationGuide('a');

        expect(markActivationGuideStep('a', 'engage')?.engage).toBe(true);
        expect(isActivationGuideVisible('a')).toBe(true);

        expect(markActivationGuideStep('a', 'prediction')?.prediction).toBe(true);
        expect(isActivationGuideVisible('a')).toBe(false);

        // a repeated mark is a no-op that keeps the state
        expect(markActivationGuideStep('a', 'engage')?.prediction).toBe(true);
    });

    it('keeps the state per account', () => {
        seedActivationGuide('a');
        seedActivationGuide('b');

        markActivationGuideStep('a', 'engage');

        expect(getActivationGuideState('a')?.engage).toBe(true);
        expect(getActivationGuideState('b')?.engage).toBe(false);
    });

    it('marks stray steps nowhere without a seed', () => {
        expect(markActivationGuideStep('stranger', 'engage')).toBeNull();
    });

    it('dismissal hides the card for that account only', () => {
        seedActivationGuide('a');
        seedActivationGuide('b');

        dismissActivationGuide('a');

        expect(isActivationGuideVisible('a')).toBe(false);
        expect(isActivationGuideVisible('b')).toBe(true);
        // dismissing twice changes nothing
        dismissActivationGuide('a');
        expect(isActivationGuideVisible('a')).toBe(false);
    });

    it('notifies subscribers on every write and bumps the revision', () => {
        const listener = vi.fn();
        const unsubscribe = subscribeActivationGuide(listener);
        const before = getActivationGuideRevision();

        seedActivationGuide('a');
        markActivationGuideStep('a', 'engage');
        dismissActivationGuide('a');

        expect(listener).toHaveBeenCalledTimes(3);
        expect(getActivationGuideRevision()).toBeGreaterThan(before);
        unsubscribe();
    });

    it('reports the expose event at most once per session and account', () => {
        expect(wasActivationGuideExposed('a')).toBe(false);

        markActivationGuideExposed('a');
        expect(wasActivationGuideExposed('a')).toBe(true);
        expect(wasActivationGuideExposed('b')).toBe(false);

        // a second mark does not throw and keeps the flag
        markActivationGuideExposed('a');
        expect(wasActivationGuideExposed('a')).toBe(true);
    });

    it('works without storage at all', () => {
        vi.stubGlobal('window', undefined);

        seedActivationGuide('a');
        expect(getActivationGuideState('a')).toBeNull();
        expect(markActivationGuideStep('a', 'engage')).toBeNull();
        expect(isActivationGuideVisible('a')).toBe(false);
        expect(wasActivationGuideExposed('a')).toBe(false);
    });

    describe('while the guide is switched off', () => {
        beforeEach(() => {
            flagState.activationGuide = false;
        });

        it('seeds nothing: no account has a guide, and nothing is written', () => {
            const listener = vi.fn();
            const unsubscribe = subscribeActivationGuide(listener);
            const revision = getActivationGuideRevision();

            seedActivationGuide('a');

            expect(getActivationGuideState('a')).toBeNull();
            expect(isActivationGuideVisible('a')).toBe(false);
            expect(listener).not.toHaveBeenCalled();
            expect(getActivationGuideRevision()).toBe(revision);
            unsubscribe();
        });

        it('hides an account seeded before the switch went off, and shows it again once back on', () => {
            flagState.activationGuide = true;
            seedActivationGuide('a');

            flagState.activationGuide = false;
            expect(isActivationGuideVisible('a')).toBe(false);

            // the stored progress outlives the switch
            flagState.activationGuide = true;
            expect(isActivationGuideVisible('a')).toBe(true);
        });
    });
});
