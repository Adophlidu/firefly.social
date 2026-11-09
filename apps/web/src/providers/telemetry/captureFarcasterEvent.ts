import type { FarcasterSignType } from '@dimensiondev/enums';

import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

export async function captureFirstTimeClickInLogin() {
    return TelemetryProvider.captureEventInSafe(EventId.FARCASTER_LOGIN_FIRST_TIME, {});
}

export async function captureReconnectClickInLogin() {
    return TelemetryProvider.captureEventInSafe(EventId.FARCASTER_LOGIN_RECONNECT, {});
}

export function captureFarcasterLoginViewOpen(signType: FarcasterSignType | null, isMobile: boolean) {
    return TelemetryProvider.captureEventInSafe(EventId.FARCASTER_LOGIN_VIEW_OPEN, {
        sign_type: signType ?? 'unknown',
        is_mobile: isMobile,
    });
}

export function captureFarcasterLoginAbandon(signType: FarcasterSignType | null, isMobile: boolean) {
    return TelemetryProvider.captureEventInSafe(EventId.FARCASTER_LOGIN_ABANDON, {
        sign_type: signType ?? 'unknown',
        is_mobile: isMobile,
    });
}

// Whether a Farcaster login completed since the login view last opened, so a
// closing login modal can tell an intentional close from an abandoned one.
let farcasterLoginCompleted = false;

export function resetFarcasterLoginCompletion() {
    farcasterLoginCompleted = false;
}

export function markFarcasterLoginCompleted() {
    farcasterLoginCompleted = true;
}

export function takeFarcasterLoginCompleted() {
    const completed = farcasterLoginCompleted;
    farcasterLoginCompleted = false;
    return completed;
}
