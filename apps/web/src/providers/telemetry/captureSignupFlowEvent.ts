import type { SignupStep } from '@dimensiondev/enums';

import type { SignupLanding } from '#/helpers/resolveNextSignupStep.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

interface SignupFlowTelemetryState {
    /** true when the Firefly account was created by this login */
    isNew: boolean;
    /** steps the flow showed, in order */
    shown: SignupStep[];
    /** when the post-login checks of this flow started (`Date.now()`), null before they start */
    startedAt: number | null;
}

/**
 * Reports the end of one /signup run: how it ended, the steps it showed and how
 * long they took (#11616). Call once per flow; the flow store's `completed`
 * flag guards against a reload of the success page reporting it twice.
 */
export function captureSignupFlowCompleteEvent(outcome: SignupLanding, flow: SignupFlowTelemetryState) {
    return TelemetryProvider.captureEventInSafe(EventId.SIGNUP_FLOW_COMPLETE, {
        outcome,
        is_new: flow.isNew,
        steps: flow.shown.join(','),
        steps_count: flow.shown.length,
        duration_ms: flow.startedAt === null ? 0 : Date.now() - flow.startedAt,
    });
}
