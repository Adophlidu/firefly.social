import { SignupStep } from '@dimensiondev/enums';

import { hasFireflyAccount } from '#/helpers/hasFireflyAccount.js';
import type { AllConnections } from '#/providers/types/Firefly.js';

export interface SignupFlowState {
    /** true when the Firefly account was created by this login (LoginResponse.isNew) */
    isNew: boolean;
    /** steps already shown (completed or skipped) in this signup flow */
    shown: SignupStep[];
    /** optional checks this account was shown in an earlier signup flow; a returning account skips them */
    seen?: SignupStep[];
}

export type SignupLanding = 'identity_active' | 'welcome_back' | 'redirect';

type OptionalSignupStep = SignupStep.AddEmail | SignupStep.ConnectAccounts;

/**
 * The order of the skippable steps after sign-in. Product decided email first
 * (FW-8177); swap the entries to change the order everywhere.
 */
export const SIGNUP_OPTIONAL_STEP_ORDER: readonly OptionalSignupStep[] = [
    SignupStep.AddEmail,
    SignupStep.ConnectAccounts,
];

/**
 * Apple ID is deliberately not counted: its relay address is not a reliable
 * contact, so an Apple-only account is still asked to add an email.
 */
export function hasEmailConnection(connections: AllConnections) {
    return connections.google.connected.length > 0 || connections.email.connected.length > 0;
}

export function hasSocialConnection(connections: AllConnections) {
    return (
        connections.twitter.connected.length > 0 ||
        connections.farcaster.connected.length > 0 ||
        connections.bsky.connected.length > 0 ||
        connections.lens.connected.some((group) => group.lens.length > 0)
    );
}

/** The profile form is mandatory until the account carries both a display name and an avatar. */
export function needsProfile(connections: AllConnections) {
    return !hasFireflyAccount(connections.account);
}

export function resolveNextSignupStep(
    connections: AllConnections,
    state: SignupFlowState,
    order: readonly OptionalSignupStep[] = SIGNUP_OPTIONAL_STEP_ORDER,
): SignupStep {
    const needs: Record<OptionalSignupStep, boolean> = {
        [SignupStep.AddEmail]: !hasEmailConnection(connections),
        [SignupStep.ConnectAccounts]: state.isNew || !hasSocialConnection(connections),
    };

    const done = (step: SignupStep) => state.shown.includes(step) || (!state.isNew && !!state.seen?.includes(step));
    const optional = order.find((step) => needs[step] && !done(step));
    if (optional) return optional;

    if (needsProfile(connections) && !state.shown.includes(SignupStep.CreateAccountForm)) {
        return SignupStep.CreateAccountForm;
    }

    return SignupStep.Success;
}

export function resolveSignupLanding(state: SignupFlowState): SignupLanding {
    if (state.isNew) return 'identity_active';
    if (state.shown.length > 0) return 'welcome_back';
    return 'redirect';
}
