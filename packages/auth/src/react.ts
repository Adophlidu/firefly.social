'use client';

import { useEffect, useState } from 'react';

import type { FireflyAuthClient } from '#/FireflyAuthClient.js';
import { pollAccessToken } from '#/internal/pollAccessToken.js';

export interface UseFireflyAccessTokenOptions {
    /**
     * Keep asking for a token while there is none, with a growing delay (1s up to 30s) and an
     * immediate check when the page becomes visible again. For pages that must pick up a session
     * the first read missed: the Firefly app host was not ready yet, or the user signed in
     * elsewhere. Default: false, the token is read once on mount.
     */
    pollWhileSignedOut?: boolean;
}

/**
 * Subscribe a component to the freshest Firefly access token from a given
 * {@link FireflyAuthClient}.
 *
 * Triggers an initial resolve (refreshing if needed) on mount and re-renders
 * whenever the token changes — proactive refresh, 401 recovery, or a cross-tab
 * login/logout. Returns `null` until the first token resolves or when signed out.
 *
 * Pass a stable client instance (e.g. a module-level singleton or one held in
 * context) so the effect doesn't re-subscribe on every render.
 */
export function useFireflyAccessToken(
    client: FireflyAuthClient,
    options: UseFireflyAccessTokenOptions = {},
): string | null {
    const { pollWhileSignedOut = false } = options;
    const [accessToken, setAccessToken] = useState<string | null>(null);

    useEffect(() => {
        let active = true;

        void client.getAccessToken().then((token) => {
            if (active) setAccessToken(token);
        });

        const unsubscribe = client.subscribe((token) => {
            if (active) setAccessToken(token);
        });

        return () => {
            active = false;
            unsubscribe();
        };
    }, [client]);

    useEffect(() => {
        if (!pollWhileSignedOut || accessToken) return;
        return pollAccessToken(client, setAccessToken);
    }, [client, pollWhileSignedOut, accessToken]);

    return accessToken;
}
