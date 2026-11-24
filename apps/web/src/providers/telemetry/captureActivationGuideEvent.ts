import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import {
    type ActivationGuideStep,
    getActivationGuideState,
    markActivationGuideStep,
} from '#/helpers/activationGuide.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/**
 * Marks one activation-guide step (#11610) done for the signed-in account and reports the funnel
 * events: `activation_guide_step_complete` for the step, and `activation_guide_complete` with the
 * time from signup seeding once both steps are done. The single entry point for every detection
 * hook (compose, post actions, prediction detail), so the funnel cannot fork.
 *
 * No-ops without a session, while the guide is switched off, for an account that was never seeded
 * (returning visitors), when the step is already done, and after the card was dismissed — the
 * telemetry stays quiet there.
 */
export function completeActivationStep(step: ActivationGuideStep) {
    if (!FEATURE_FLAGS.activationGuide) return;
    const rawAccountId = useFireflyProfileStore.getState().currentProfileSession?.profileId;
    if (!rawAccountId) return;
    const accountId = String(rawAccountId);

    const before = getActivationGuideState(accountId);
    if (!before || before.dismissed || before[step]) return;

    const after = markActivationGuideStep(accountId, step);
    if (!after) return;

    TelemetryProvider.captureEventInSafe(EventId.ACTIVATION_GUIDE_STEP_COMPLETE, { step });
    if (after.engage && after.prediction) {
        TelemetryProvider.captureEventInSafe(EventId.ACTIVATION_GUIDE_COMPLETE, {
            duration_ms: Date.now() - after.seededAt,
        });
    }
}

/** The card became visible to this account (at most once per session; the card dedupes). */
export function captureActivationGuideExpose(stepEngageDone: boolean, stepPredictionDone: boolean) {
    return TelemetryProvider.captureEventInSafe(EventId.ACTIVATION_GUIDE_EXPOSE, {
        step_engage_done: stepEngageDone,
        step_prediction_done: stepPredictionDone,
    });
}

/** The visitor closed the card before finishing; reports how far they got. */
export function captureActivationGuideDismiss(stepEngageDone: boolean, stepPredictionDone: boolean) {
    return TelemetryProvider.captureEventInSafe(EventId.ACTIVATION_GUIDE_DISMISS, {
        step_engage_done: stepEngageDone,
        step_prediction_done: stepPredictionDone,
    });
}
