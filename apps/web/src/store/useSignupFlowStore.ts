import type { SignupStep } from '@dimensiondev/enums';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { createSelectors } from '#/helpers/createSelector.js';

/**
 * Progress of the /signup post-login checks. Kept in sessionStorage so it
 * survives the full-page redirects of the Google, Apple and Telegram logins.
 * The page to go back to when the flow is over is not here: it travels in the
 * `?next=` search param, like the proxy's signed-out redirect writes it.
 */
interface SignupFlowStore {
    /** the Firefly account the flow belongs to; a different account resets it */
    accountId: string | null;
    /** true when the Firefly account was created by this login */
    isNew: boolean;
    /** steps already shown (completed or skipped) in this flow */
    shown: SignupStep[];
    /** the /signup URL to come back to after a login that leaves the page (Telegram, mobile app scan) */
    returnPath: string | null;
    /** when this flow's post-login checks started; the completion event measures its duration from here */
    startedAt: number | null;
    /** the completion event was sent for this flow, so a reload of the success page does not resend it */
    completed: boolean;
    start: (accountId: string, isNew: boolean) => void;
    markShown: (step: SignupStep) => void;
    markCompleted: () => void;
    /** forget `step` and everything shown after it (the user navigated back to it) */
    backTo: (step: SignupStep) => void;
    setReturnPath: (path: string | null) => void;
    reset: () => void;
}

const useSignupFlowStoreBase = create<SignupFlowStore, [['zustand/persist', unknown], ['zustand/immer', never]]>(
    persist(
        immer((set) => ({
            accountId: null,
            isNew: false,
            shown: [],
            returnPath: null,
            startedAt: null,
            completed: false,
            start: (accountId, isNew) =>
                set((state) => {
                    if (state.accountId === accountId) return;
                    state.accountId = accountId;
                    state.isNew = isNew;
                    state.shown = [];
                    state.startedAt = Date.now();
                    state.completed = false;
                }),
            markShown: (step) =>
                set((state) => {
                    if (state.shown.includes(step)) return;
                    state.shown.push(step);
                }),
            markCompleted: () =>
                set((state) => {
                    state.completed = true;
                }),
            backTo: (step) =>
                set((state) => {
                    const index = state.shown.indexOf(step);
                    if (index === -1) return;
                    state.shown = state.shown.slice(0, index);
                }),
            setReturnPath: (path) =>
                set((state) => {
                    state.returnPath = path && path.startsWith('/') && !path.startsWith('//') ? path : null;
                }),
            reset: () =>
                set((state) => {
                    state.accountId = null;
                    state.isNew = false;
                    state.shown = [];
                    state.returnPath = null;
                    state.startedAt = null;
                    state.completed = false;
                }),
        })),
        {
            name: 'signup-flow',
            storage: createJSONStorage(() => sessionStorage),
        },
    ),
);

export const useSignupFlowStore = createSelectors(useSignupFlowStoreBase);
