import { FarcasterSignType } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
    captureFarcasterLoginAbandon,
    captureFarcasterLoginViewOpen,
    markFarcasterLoginCompleted,
    resetFarcasterLoginCompletion,
    takeFarcasterLoginCompleted,
} from '#/providers/telemetry/captureFarcasterEvent.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

vi.mock('#/providers/telemetry/index.js', () => ({
    TelemetryProvider: { captureEventInSafe: vi.fn(async () => {}) },
}));

describe('Farcaster login funnel telemetry', () => {
    beforeEach(() => {
        vi.mocked(TelemetryProvider.captureEventInSafe).mockClear();
        resetFarcasterLoginCompletion();
    });

    test('reports the sign type, falling back to unknown while the mobile picker is up', () => {
        captureFarcasterLoginViewOpen(FarcasterSignType.RelayService, false);
        captureFarcasterLoginViewOpen(null, true);

        expect(TelemetryProvider.captureEventInSafe).toHaveBeenNthCalledWith(1, EventId.FARCASTER_LOGIN_VIEW_OPEN, {
            sign_type: FarcasterSignType.RelayService,
            is_mobile: false,
        });
        expect(TelemetryProvider.captureEventInSafe).toHaveBeenNthCalledWith(2, EventId.FARCASTER_LOGIN_VIEW_OPEN, {
            sign_type: 'unknown',
            is_mobile: true,
        });
    });

    test('a completed login is consumed once, so only the first close without success reports an abandon', () => {
        markFarcasterLoginCompleted();
        expect(takeFarcasterLoginCompleted()).toBe(true);
        expect(takeFarcasterLoginCompleted()).toBe(false);

        captureFarcasterLoginAbandon(FarcasterSignType.RelayService, true);
        expect(TelemetryProvider.captureEventInSafe).toHaveBeenCalledWith(EventId.FARCASTER_LOGIN_ABANDON, {
            sign_type: FarcasterSignType.RelayService,
            is_mobile: true,
        });
    });

    test('opening the view again clears a completion from a previous attempt', () => {
        markFarcasterLoginCompleted();
        resetFarcasterLoginCompletion();
        expect(takeFarcasterLoginCompleted()).toBe(false);
    });
});
