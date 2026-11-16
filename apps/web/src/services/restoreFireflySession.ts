import { NOT_DEPEND_SECRET } from '@dimensiondev/constants/static';
import { SessionType, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { NotAllowedError, TimeoutError, UnreachableError } from '@dimensiondev/utils/error';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { first } from 'lodash-es';
import urlcat from 'urlcat';

import { FetchError, LoginEmailError } from '#/constants/error.js';
import { fetch } from '#/helpers/fetch.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import { getPdsServiceHostFromSession } from '#/providers/bsky/getPdsServiceUrlFromSession.js';
import type { BskySession } from '#/providers/bsky/Session.js';
import { patchFarcasterSessionRequired } from '#/providers/farcaster/patchFarcasterSessionRequired.js';
import { FarcasterSession } from '#/providers/farcaster/Session.js';
import { loginTelegram } from '#/providers/firefly/auth/loginTelegram.js';
import { FireflySession } from '#/providers/firefly/Session.js';
import type { LensSession } from '#/providers/lens/Session.js';
import type { ThirdPartySession } from '#/providers/third-party/Session.js';
import { resolveTwitterResponseData } from '#/providers/twitter/resolveTwitterResponseData.js';
import { TwitterSession } from '#/providers/twitter/Session.js';
import type { LoginResponse } from '#/providers/types/Firefly.js';
import type { Session } from '#/providers/types/Session.js';
import { settings } from '#/settings/index.js';
import type { ResponseJson } from '#/types/utility.js';

type LoginData = NonNullable<LoginResponse['data']>;

function createFireflySessionFromLoginData(data: LoginData, parent: Session): FireflySession {
    const v3Enabled = envs.external.NEXT_PUBLIC_FIREFLY_JWT_V3 === STATUS.Enabled;

    // Prefer v3 access token; fall back to legacy token while backend compat is active.
    return new FireflySession(
        data.uid ?? data.accountId,
        /**
         * @deprecated legacy access token
         * only used for restoring session from storage
         * use empty string for new sessions
         */
        v3Enabled ? '' : data.accessToken,
        parent,
        null,
        false,
        {
            isNew: data.isNew,
            uid: data.uid,
            accountId: data.accountId,
            avatar: data.avatar,
            displayName: data.displayName,
        },
        {
            accessToken: data.access_token_v3, // v3 token — primary auth for all users
            refreshToken: data.refresh_token_v3,
            sessionId: data.session_id,
        },
    );
}

async function restoreFireflySessionFromLens(session: LensSession, signal?: AbortSignal) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/auth/lens/login');
    const response = await fetchJson<LoginResponse>(url, {
        method: 'POST',
        body: JSON.stringify({
            accessToken: session.token,
            version: 'v3',
        }),
        signal,
    });
    const data = resolveFireflyResponseData(response);
    return createFireflySessionFromLoginData(data, session);
}

async function restoreFireflySessionFromFarcaster(session: FarcasterSession, signal?: AbortSignal) {
    const isGrantByPermission = FarcasterSession.isGrantByPermission(session, true);
    const isRelayService = FarcasterSession.isRelayService(session);
    if (!isGrantByPermission && !isRelayService)
        throw new NotAllowedError(
            '[restoreFireflySession] Only grant-by-permission or relay service sessions are allowed.',
        );

    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/auth/farcaster/login');
    let response: Response;
    try {
        response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                token: isGrantByPermission ? session.signerRequestToken : undefined,
                channelToken: isRelayService ? session.channelToken : undefined,
            }),
            signal,
        });
    } catch (error) {
        // The fetch wrapper throws a FetchError for any non-2xx response; the backend answers
        // 400 "Farcaster login timed out" when the QR code was not confirmed in time.
        if (error instanceof FetchError && error.errorMessage?.includes('Farcaster login timed out'))
            throw new TimeoutError('[restoreFireflySession] Farcaster login timed out.');
        throw error;
    }

    const json: LoginResponse = await response.json();
    const data = resolveFireflyResponseData(json);
    if (data.fid && data.accountId && (data.access_token_v3 || data.accessToken)) {
        patchFarcasterSessionRequired(session as FarcasterSession, data.fid, data.farcaster_signer_private_key);
        return createFireflySessionFromLoginData(data, session);
    }
    throw new Error('[restoreFireflySession] Failed to restore firefly session.');
}

async function restoreFireflySessionFromTwitter(session: TwitterSession, signal?: AbortSignal) {
    const encryptedResponse = await fetchJson<ResponseJson<string>>('/api/twitter/auth', {
        method: 'POST',
        headers: TwitterSession.payloadToHeaders(session.payload),
        signal,
    });
    const encrypted = resolveTwitterResponseData(encryptedResponse);

    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/auth/exchange/twitter');
    const response = await fetchJson<LoginResponse>(url, {
        method: 'POST',
        body: JSON.stringify({
            data: encrypted,
        }),
        signal,
    });

    const data = resolveFireflyResponseData(response);
    return createFireflySessionFromLoginData(data, session);
}

async function restoreFireflySessionFromBsky(session: BskySession, signal?: AbortSignal) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/auth/bsky/login');
    const response = await fetchJson<LoginResponse>(url, {
        method: 'POST',
        body: JSON.stringify({
            did: session.did,
            token: session.sessionPayload.accessJwt,
            serviceEndpoint: getPdsServiceHostFromSession(session),
        }),
        signal,
    });

    const data = resolveFireflyResponseData(response);
    return createFireflySessionFromLoginData(data, session);
}

async function restoreFireflySessionFromApple(session: ThirdPartySession, signal?: AbortSignal) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/auth/apple/login');
    const response = await fetchJson<LoginResponse>(url, {
        method: 'POST',
        body: JSON.stringify({
            authorizationToken: session.token,
            nonce: session.payload?.nonce,
        }),
        signal,
    });
    const data = resolveFireflyResponseData(response);
    return createFireflySessionFromLoginData(data, session);
}

async function restoreFireflySessionFromGoogle(session: ThirdPartySession, signal?: AbortSignal) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/auth/google/login');
    const response = await fetchJson<LoginResponse>(url, {
        method: 'POST',
        body: JSON.stringify({
            idToken: session.token,
        }),
        signal,
    });

    const data = resolveFireflyResponseData(response);
    return createFireflySessionFromLoginData(data, session);
}

async function restoreFireflySessionFromTelegram(session: ThirdPartySession, signal?: AbortSignal) {
    const data = await loginTelegram(session.token);
    return createFireflySessionFromLoginData(data, session);
}

async function restoreFireflySessionFromEmail(session: ThirdPartySession, signal?: AbortSignal) {
    if (!session.payload?.email || !session.payload?.passcode) throw new Error('Email and passcode are required.');
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/auth/email/login');
    const response = await fetchJson<LoginResponse>(
        url,
        {
            method: 'POST',
            body: JSON.stringify({
                email: session.payload.email,
                otp: session.payload.passcode,
            }),
            signal,
        },
        { noStrictOK: true },
    );

    if (response.code === 1639) throw new LoginEmailError(first(response.error));

    const data = resolveFireflyResponseData(response);

    if (session.profileId === NOT_DEPEND_SECRET) {
        session.profileId = data.accountId;
        session.token = data.accessToken;
        session.payload = {
            ...session.payload,
            accountId: data.accountId,
            accessToken: data.accessToken,
        };
    }
    return createFireflySessionFromLoginData(data, session);
}

/**
 * Restore firefly session from a lens or farcaster session.
 * @param session
 * @param signal
 * @returns
 */
export function restoreFireflySession(session: Session, signal?: AbortSignal) {
    switch (session.type) {
        case SessionType.Lens:
            return restoreFireflySessionFromLens(session as LensSession, signal);
        case SessionType.Farcaster:
            return restoreFireflySessionFromFarcaster(session as FarcasterSession, signal);
        case SessionType.Twitter:
            return restoreFireflySessionFromTwitter(session as TwitterSession, signal);
        case SessionType.Bsky:
            return restoreFireflySessionFromBsky(session as BskySession, signal);
        case SessionType.Apple:
            return restoreFireflySessionFromApple(session as ThirdPartySession, signal);
        case SessionType.Google:
            return restoreFireflySessionFromGoogle(session as ThirdPartySession, signal);
        case SessionType.Telegram:
            return restoreFireflySessionFromTelegram(session as ThirdPartySession, signal);
        case SessionType.Firefly:
            throw new NotAllowedError('[restoreFireflySession] Firefly session is not allowed.');
        case SessionType.FireflyLens:
            throw new NotAllowedError('[restoreFireflySession] Firefly Lens session is not allowed.');
        case SessionType.Email:
            return restoreFireflySessionFromEmail(session as ThirdPartySession, signal);
        default:
            safeUnreachable(session.type);
            throw new UnreachableError('[restoreFireflySession] session type', session.type);
    }
}
