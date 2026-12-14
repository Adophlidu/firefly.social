import { FireflyAuthClient } from '@dimensiondev/auth';
import { SessionType, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { bom } from '@dimensiondev/utils/bom';

import { FetchError, FireflyUnauthorizedError } from '#/constants/error.js';
import {
    EVENT_FIREFLY_SESSION_REFRESHED,
    EVENT_FIREFLY_SESSION_SWITCHED,
    EVENT_FIREFLY_SESSION_UNAUTHORIZED,
} from '#/constants/event.js';
import { dispatchCustomEvent } from '#/helpers/dispatchCustomEvents.js';
import type { NextFetchersOptions } from '#/helpers/fetch.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { SessionHolder, SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import { settings } from '#/settings/index.js';

/** A 401 from the API — the only response a token refresh can recover from. */
function isUnauthorizedResponse(error: unknown): boolean {
    return error instanceof FetchError && error.status === 401;
}

/** The v3 access token, falling back to the legacy token (used server-side, which has no shared storage). */
function resolveToken(session: FireflySession): string {
    return session.jwtPayload?.accessToken ?? session.token;
}

/**
 * Maintains the freshest Firefly access token from the shared `firefly-state`
 * storage: JWT v3 refresh, cross-tab/sub-site rotation under one origin lock,
 * and legacy→v3 upgrade. `policy` follows the JWT v3 rollout flag. Native is
 * handled by the holder directly (see below), so this is pinned to `web`.
 */
const fireflyAuthClient = new FireflyAuthClient({
    mode: 'web',
    fireflyRootUrl: settings.FIREFLY_ROOT_URL,
    policy: envs.external.NEXT_PUBLIC_FIREFLY_JWT_V3 === STATUS.Enabled ? 'auto' : 'legacy',
    headers: { 'x-vercel-protection-bypass': process.env.VERCEL_AUTOMATION_BYPASS_SECRET },
});

const FIREFLY_SESSION_REPLACEMENT_KEY = 'firefly-session-replacement';
const FIREFLY_SESSION_REPLACEMENT_TTL_MS = 30_000;
let ownedFireflySessionReplacement: string | undefined;

interface FireflySessionReplacement {
    expiresAt: number;
    id: string;
}

function readFireflySessionReplacement(): FireflySessionReplacement | null {
    try {
        const storage = bom.localStorage;
        if (!storage) return null;
        const marker = JSON.parse(storage.getItem(FIREFLY_SESSION_REPLACEMENT_KEY) ?? 'null') as unknown;
        if (!marker || typeof marker !== 'object') return null;
        const { expiresAt, id } = marker as Partial<FireflySessionReplacement>;
        if (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt) || typeof id !== 'string') return null;
        return { expiresAt, id };
    } catch {
        return null;
    }
}

function getFireflySessionReplacementRemainingMs() {
    const marker = readFireflySessionReplacement();
    return marker ? Math.max(0, marker.expiresAt - Date.now()) : 0;
}

export function beginFireflySessionReplacement() {
    ownedFireflySessionReplacement = undefined;

    try {
        const marker = {
            expiresAt: Date.now() + FIREFLY_SESSION_REPLACEMENT_TTL_MS,
            id: crypto.randomUUID(),
        } satisfies FireflySessionReplacement;
        bom.localStorage?.setItem(FIREFLY_SESSION_REPLACEMENT_KEY, JSON.stringify(marker));
        ownedFireflySessionReplacement = marker.id;
        return marker.id;
    } catch {
        return undefined;
    }
}

export function getOwnedFireflySessionReplacement() {
    const marker = readFireflySessionReplacement();
    if (!marker || marker.id !== ownedFireflySessionReplacement || marker.expiresAt <= Date.now()) return undefined;
    return ownedFireflySessionReplacement;
}

export function finishFireflySessionReplacement(expectedId?: string) {
    if (!expectedId) return;

    try {
        if (readFireflySessionReplacement()?.id !== expectedId) return;
        bom.localStorage?.removeItem(FIREFLY_SESSION_REPLACEMENT_KEY);
        if (ownedFireflySessionReplacement === expectedId) ownedFireflySessionReplacement = undefined;
    } catch {
        return;
    }
}

class FireflySessionHolder extends SessionHolder<FireflySession> {
    /** Latches once a 401 survived a refresh; later requests fail fast. */
    private unauthorized = false;
    private replacementDeadline: ReturnType<typeof setTimeout> | undefined;

    constructor() {
        super();
        // The client rotates the token in storage (here or in a sibling tab/sub-site).
        // Re-read the rotated session and keep the in-memory session + app listeners in sync.
        fireflyAuthClient.subscribe((token: string | null) => {
            const session = getSessionFromStorage(SessionType.Firefly);
            if (!token || !session) {
                if (this.deferMissingSessionDuringReplacement()) return;
                if (!this.internalSession) return;
                this.removeSession();
                this.notifyUnauthorizedOnce();
                return;
            }
            this.clearReplacementDeadline();
            // A different persisted profile means another tab switched accounts.
            // This tab cannot safely reconstruct all matching social stores, so
            // clear its old authority and cached private data immediately.
            if (this.internalSession && this.internalSession.profileId !== session.profileId) {
                this.removeSession();
                dispatchCustomEvent(EVENT_FIREFLY_SESSION_SWITCHED);
                return;
            }
            this.internalSession = session;
            dispatchCustomEvent(EVENT_FIREFLY_SESSION_REFRESHED, session.serialize());
        });
    }

    override async resumeSession(session: FireflySession): Promise<void> {
        this.unauthorized = false;
        await super.resumeSession(session);
    }

    override removeSession(): void {
        this.unauthorized = false;
        this.clearReplacementDeadline();
        super.removeSession();
    }

    override async fetchWithSession<T>(url: string, init?: RequestInit, options?: NextFetchersOptions) {
        if (this.unauthorized) throw new FireflyUnauthorizedError();

        const startedProfileId = this.sessionRequired.profileId;
        this.assertRequestIdentity(startedProfileId);

        // Native: the host app owns auth — single request, no client-side refresh.
        if (nativeBridgeProvider.supported) {
            const authToken = await this.waitForToken(
                () => nativeBridgeProvider.request(SupportedMethod.GET_AUTHORIZATION, {}),
                init?.signal,
            );
            this.assertRequestIdentity(startedProfileId);
            return this.fetchWithTokenForIdentity<T>(startedProfileId, url, authToken, init, options);
        }

        // Web: the freshest token from shared storage (the client refreshes/rotates it).
        // Server: no shared storage, so fall back to the resumed session's token.
        const token =
            (await this.waitForToken<string | null>(() => fireflyAuthClient.getAccessToken(), init?.signal)) ??
            resolveToken(this.sessionRequired);
        this.assertRequestIdentity(startedProfileId);

        try {
            return await this.fetchWithTokenForIdentity<T>(startedProfileId, url, token, init, options);
        } catch (error) {
            // A 401 may be recoverable (clock skew, revocation): refresh and retry once.
            if (!isUnauthorizedResponse(error)) throw error;
            return this.fetchWithTokenAfterRefresh<T>(startedProfileId, url, init, options);
        }
    }

    /**
     * The access token `fetchWithSession` would attach, for requests that must not go through its
     * 401 refresh-and-retry (the Cards Safe submissions: a pull must never be sent twice, and their
     * 401 payment-PIN envelopes are not session errors).
     */
    async getAccessToken(signal?: AbortSignal): Promise<string> {
        if (this.unauthorized) throw new FireflyUnauthorizedError();

        const startedProfileId = this.sessionRequired.profileId;
        this.assertRequestIdentity(startedProfileId);

        const token = nativeBridgeProvider.supported
            ? await this.waitForToken(() => nativeBridgeProvider.request(SupportedMethod.GET_AUTHORIZATION, {}), signal)
            : ((await this.waitForToken<string | null>(() => fireflyAuthClient.getAccessToken(), signal)) ??
              resolveToken(this.sessionRequired));
        this.assertRequestIdentity(startedProfileId);
        return token;
    }

    /** Refresh once, then retry. A still-401 means the session is unrecoverable. */
    private async fetchWithTokenAfterRefresh<T>(
        startedProfileId: string,
        url: string,
        init?: RequestInit,
        options?: NextFetchersOptions,
    ): Promise<T> {
        this.assertRequestIdentity(startedProfileId);
        const token =
            (await this.waitForToken<string | null>(() => fireflyAuthClient.refresh(), init?.signal)) ??
            resolveToken(this.sessionRequired);
        this.assertRequestIdentity(startedProfileId);

        try {
            return await this.fetchWithTokenForIdentity<T>(startedProfileId, url, token, init, options);
        } catch (error) {
            // Refresh didn't help: token is dead. Notify once and surface the signed-out error.
            if (!isUnauthorizedResponse(error)) throw error;
            this.assertRequestIdentity(startedProfileId);
            this.notifyUnauthorizedOnce();
            throw new FireflyUnauthorizedError();
        }
    }

    /** Issues the request with a Bearer token. */
    private fetchWithToken<T>(url: string, token: string, init?: RequestInit, options?: NextFetchersOptions) {
        return fetchJson<T>(url, { ...init, headers: { ...init?.headers, Authorization: `Bearer ${token}` } }, options);
    }

    private async fetchWithTokenForIdentity<T>(
        startedProfileId: string,
        url: string,
        token: string,
        init?: RequestInit,
        options?: NextFetchersOptions,
    ) {
        try {
            const result = await this.fetchWithToken<T>(url, token, init, options);
            this.assertRequestIdentity(startedProfileId);
            return result;
        } catch (error) {
            this.assertRequestIdentity(startedProfileId);
            throw error;
        }
    }

    /** Dispatches the unauthorized event once; concurrent 401s funnel through here. */
    private notifyUnauthorizedOnce() {
        if (this.unauthorized) return;
        this.unauthorized = true;
        dispatchCustomEvent(EVENT_FIREFLY_SESSION_UNAUTHORIZED);
    }

    private async waitForToken<T>(resolve: () => Promise<T>, signal?: AbortSignal | null): Promise<T> {
        if (!signal) return resolve();
        signal.throwIfAborted();

        let handleAbort: (() => void) | undefined;
        const aborted = new Promise<never>((_, reject) => {
            handleAbort = () => reject(signal.reason ?? new DOMException('The request was aborted.', 'AbortError'));
            signal.addEventListener('abort', handleAbort, { once: true });
        });

        try {
            return await Promise.race([resolve(), aborted]);
        } finally {
            if (handleAbort) signal.removeEventListener('abort', handleAbort);
        }
    }

    private deferMissingSessionDuringReplacement(): boolean {
        const remainingMs = getFireflySessionReplacementRemainingMs();
        if (!remainingMs) return false;

        this.clearReplacementDeadline();
        this.replacementDeadline = setTimeout(
            () => {
                this.replacementDeadline = undefined;
                const session = getSessionFromStorage(SessionType.Firefly);
                if (session) return;
                if (this.deferMissingSessionDuringReplacement()) return;
                if (!this.internalSession) return;
                this.removeSession();
                this.notifyUnauthorizedOnce();
            },
            Math.min(remainingMs + 1, 250),
        );
        return true;
    }

    private clearReplacementDeadline() {
        if (this.replacementDeadline) clearTimeout(this.replacementDeadline);
        this.replacementDeadline = undefined;
    }

    private assertRequestIdentity(startedProfileId: string) {
        if (this.internalSession?.profileId !== startedProfileId) throw new SessionTransitionSupersededError();

        // On web, FireflyAuthClient reads the shared persisted session. Refuse a
        // token if another tab switched that storage to a different identity
        // while this holder still represents the old account.
        if (!nativeBridgeProvider.supported && bom.localStorage) {
            const persistedSession = getSessionFromStorage(SessionType.Firefly);
            if (persistedSession?.profileId !== startedProfileId) {
                throw new SessionTransitionSupersededError();
            }
        }
    }

    override fetchWithoutSession<T>(url: string, init?: RequestInit, options?: NextFetchersOptions) {
        return fetchJson<T>(url, init, options);
    }
}

export const fireflySessionHolder = new FireflySessionHolder();
