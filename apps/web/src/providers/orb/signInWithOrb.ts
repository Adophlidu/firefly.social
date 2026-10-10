import { ORB_API_URL } from '@dimensiondev/constants/static';
import { delay } from '@dimensiondev/utils/delay';
import { AbortError, InvalidResultError } from '@dimensiondev/utils/error';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import type { InitSiteSignInData, OrbResponse, PollSiteSignInData } from '#/providers/orb/type.js';

const POLL_INTERVAL = 2500;
const APPROVAL_WINDOW = 5 * 60 * 1000;

export interface OrbSignInQr {
    qrCode: string;
    deepLink: string;
    expiresAt: number;
}

interface SignInWithOrbOptions {
    signal?: AbortSignal;
    onQr: (qr: OrbSignInQr) => void;
}

function toBase64Url(bytes: Uint8Array) {
    return btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/[=]+$/, '');
}

function randomBase64Url() {
    return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

async function sha256Base64Url(value: string) {
    return toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
}

async function postOrb<T>(path: string, body: Record<string, string>, signal?: AbortSignal) {
    // Must be sent from the browser: Orb identifies the site by the Origin header.
    const response = await fetchJson<OrbResponse<T>>(urlcat(ORB_API_URL, path), {
        method: 'POST',
        body: JSON.stringify(body),
        signal,
    });
    if (response.status !== 'SUCCESS' || !response.data) {
        throw new Error(response.msg || `Failed to sign in with Orb (${path})`);
    }
    return response.data;
}

function resolveExpiresAt(value: string | number) {
    // accept ms, seconds or an ISO string; fall back to the ~5 minute approval window
    const time = typeof value === 'number' && value < 1e12 ? value * 1000 : new Date(value).getTime();
    return Number.isFinite(time) ? time : Date.now() + APPROVAL_WINDOW;
}

async function wait(ms: number, signal?: AbortSignal) {
    await delay(ms);
    if (signal?.aborted) throw new AbortError();
}

/**
 * Sign in with Orb browser-site protocol (SIWO): init with PKCE, show the
 * approval QR, then poll until the Orb app approves. Credentials are released once.
 */
export async function signInWithOrb({ signal, onQr }: SignInWithOrbOptions) {
    const state = randomBase64Url();
    const codeVerifier = randomBase64Url();
    const codeChallenge = await sha256Base64Url(codeVerifier);

    let init = await postOrb<InitSiteSignInData>('/init-site-sign-in', { state, codeChallenge }, signal);
    while (init.phase === 'PROVISIONING') {
        await wait(init.retryAfterMs || 10_000, signal);
        init = await postOrb<InitSiteSignInData>('/init-site-sign-in', { state, codeChallenge }, signal);
    }

    const expiresAt = resolveExpiresAt(init.expiresAt);
    onQr({ qrCode: init.qrCode, deepLink: init.deepLink, expiresAt });

    while (Date.now() < expiresAt) {
        const result = await postOrb<PollSiteSignInData>(
            '/poll-site-sign-in',
            { session: init.session, state, codeVerifier },
            signal,
        );
        if (result.processed) return result;
        await wait(POLL_INTERVAL, signal);
    }

    // the approval QR expired
    throw new InvalidResultError();
}
