import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { captureAccountLoginEvent, resolveSignInEventId } from '#/providers/telemetry/captureAccountEvent.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import type { Account } from '#/providers/types/Account.js';
import { EventId } from '#/providers/types/Telemetry.js';

vi.mock('#/providers/telemetry/index.js', () => ({
    TelemetryProvider: { captureEvent: vi.fn(async () => {}) },
}));

vi.mock('#/helpers/getProfilesFromStorage.js', () => ({
    getProfilesFromStorage: () => [],
}));

function createAccount(
    profileSource: Source.Twitter | Source.Google | Source.Lens,
    origin?: Account['origin'],
): Account {
    return {
        origin,
        profile: {
            ...createDummyProfile(profileSource === Source.Google ? Source.Farcaster : profileSource, profileSource),
            profileId: '1',
            handle: 'alice',
        },
        session: {} as Account['session'],
    };
}

describe('sign-in telemetry (FW-8177)', () => {
    beforeEach(() => {
        vi.mocked(TelemetryProvider.captureEvent).mockClear();
    });

    test('keeps the Jira event contract complete', () => {
        expect(Object.values(EventId).filter((id) => /^signin_.+_success$/.test(id))).toEqual([
            'signin_firefly_app_success',
            'signin_orb_app_success',
            'signin_google_success',
            'signin_email_success',
            'signin_apple_success',
            'signin_tg_success',
            'signin_x_success',
            'signin_lens_success',
            'signin_far_success',
            'signin_bsky_success',
        ]);
    });

    test('maps every login source to its sign-in event', () => {
        expect(resolveSignInEventId(Source.Farcaster)).toBe(EventId.SIGN_IN_FAR_SUCCESS);
        expect(resolveSignInEventId(Source.Lens)).toBe(EventId.SIGN_IN_LENS_SUCCESS);
        expect(resolveSignInEventId(Source.Twitter)).toBe(EventId.SIGN_IN_X_SUCCESS);
        expect(resolveSignInEventId(Source.Bsky)).toBe(EventId.SIGN_IN_BSKY_SUCCESS);
        expect(resolveSignInEventId(Source.Google)).toBe(EventId.SIGN_IN_GOOGLE_SUCCESS);
        expect(resolveSignInEventId(Source.Apple)).toBe(EventId.SIGN_IN_APPLE_SUCCESS);
        expect(resolveSignInEventId(Source.Telegram)).toBe(EventId.SIGN_IN_TG_SUCCESS);
        expect(resolveSignInEventId(Source.Email)).toBe(EventId.SIGN_IN_EMAIL_SUCCESS);
    });

    test('a login fires the legacy event and the sign-in event', async () => {
        await captureAccountLoginEvent(createAccount(Source.Twitter));

        const ids = vi.mocked(TelemetryProvider.captureEvent).mock.calls.map(([id]) => id);
        expect(ids).toEqual([EventId.X_ACCOUNT_LOG_IN_SUCCESS, EventId.SIGN_IN_X_SUCCESS]);
    });

    test('a third-party bind resolves the sign-in event from the profile source', async () => {
        await captureAccountLoginEvent(createAccount(Source.Google));

        const ids = vi.mocked(TelemetryProvider.captureEvent).mock.calls.map(([id]) => id);
        expect(ids).toEqual([EventId.GOOGLE_ACCOUNT_LOG_IN_SUCCESS, EventId.SIGN_IN_GOOGLE_SUCCESS]);
    });

    test('an Orb sign-in is not double counted as a Lens sign-in', async () => {
        await captureAccountLoginEvent(createAccount(Source.Lens, 'orb'));

        const ids = vi.mocked(TelemetryProvider.captureEvent).mock.calls.map(([id]) => id);
        expect(ids).toEqual([EventId.LENS_ACCOUNT_LOG_IN_SUCCESS]);
    });

    test('accounts pulled in by a token sync do not count as sign-ins', async () => {
        await captureAccountLoginEvent(createAccount(Source.Twitter, 'sync'));

        const ids = vi.mocked(TelemetryProvider.captureEvent).mock.calls.map(([id]) => id);
        expect(ids).toEqual([EventId.X_ACCOUNT_LOG_IN_SUCCESS]);
    });
});
