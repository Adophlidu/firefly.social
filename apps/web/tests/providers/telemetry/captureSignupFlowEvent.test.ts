import { SignupStep } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { captureSignupFlowCompleteEvent } from '#/providers/telemetry/captureSignupFlowEvent.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

vi.mock('#/providers/telemetry/index.js', () => ({
    TelemetryProvider: { captureEventInSafe: vi.fn(async () => {}) },
}));

describe('signup flow telemetry', () => {
    beforeEach(() => {
        vi.mocked(TelemetryProvider.captureEventInSafe).mockClear();
    });

    test('reports the landing with the steps shown and the elapsed time', () => {
        const now = vi.spyOn(Date, 'now').mockReturnValue(90_000);

        captureSignupFlowCompleteEvent('welcome_back', {
            isNew: false,
            shown: [SignupStep.AddEmail, SignupStep.CreateAccountForm],
            startedAt: 30_000,
        });

        expect(TelemetryProvider.captureEventInSafe).toHaveBeenCalledWith(EventId.SIGNUP_FLOW_COMPLETE, {
            outcome: 'welcome_back',
            is_new: false,
            steps: 'add_email,create_account_form',
            steps_count: 2,
            duration_ms: 60_000,
        });
        now.mockRestore();
    });

    test('a flow without a start time reports a zero duration', () => {
        captureSignupFlowCompleteEvent('redirect', { isNew: true, shown: [], startedAt: null });

        expect(TelemetryProvider.captureEventInSafe).toHaveBeenCalledWith(EventId.SIGNUP_FLOW_COMPLETE, {
            outcome: 'redirect',
            is_new: true,
            steps: '',
            steps_count: 0,
            duration_ms: 0,
        });
    });
});
