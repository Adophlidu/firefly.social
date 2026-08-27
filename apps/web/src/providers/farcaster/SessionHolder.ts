import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import type { NextFetchersOptions } from '#/helpers/fetch.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import { SessionHolder } from '#/providers/base/SessionHolder.js';
import type { FarcasterSession } from '#/providers/farcaster/Session.js';

class FarcasterSessionHolder extends SessionHolder<FarcasterSession> {
    override async resumeSession(session: FarcasterSession) {
        await super.resumeSession(session);
    }

    override async fetchWithSession<T>(url: string, init?: RequestInit, options?: NextFetchersOptions) {
        const authToken = nativeBridgeProvider.supported
            ? await nativeBridgeProvider.request(SupportedMethod.GET_AUTHORIZATION, {})
            : this.sessionRequired.token;
        return fetchJson<T>(
            url,
            {
                ...init,
                headers: { ...init?.headers, Authorization: `Bearer ${authToken}` },
            },
            options,
        );
    }

    override fetchWithoutSession<T>(url: string, init?: RequestInit, options?: NextFetchersOptions) {
        return fetchJson<T>(url, init, options);
    }
}

export const farcasterSessionHolder = new FarcasterSessionHolder();
