import type { SocialSource } from '@dimensiondev/enums';

import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

/** A Follow clicked while signed out, completed automatically once the visitor signed in (#11603). */
export function capturePendingFollowCompleteEvent(source: SocialSource) {
    return TelemetryProvider.captureEventInSafe(EventId.PENDING_FOLLOW_COMPLETE, { source });
}
