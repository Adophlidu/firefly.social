/// @vitest-environment jsdom

import { IframeBridgeMethod } from '@dimensiondev/iframe-bridge';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
    enqueueMessageFromError,
    getProfileRelation,
    isHostAvailable,
    requestTip,
    resolveHostPath,
    toggleProfileFollow,
    toggleProfileMute,
} from '#/bridge/host.js';

const { request } = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('@dimensiondev/iframe-bridge', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/iframe-bridge')>()),
    iframeBridgeProvider: { request },
}));

/** The adapter only talks to the host when framed; jsdom's window is its own parent by default. */
function pretendEmbedded() {
    vi.spyOn(window, 'parent', 'get').mockReturnValue({} as Window);
}

beforeEach(() => {
    request.mockResolvedValue(undefined);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

describe('requestTip', () => {
    test('gives the host far longer than the bridge default to complete an interactive tip', async () => {
        pretendEmbedded();
        request.mockResolvedValue(null);

        await requestTip({ source: 'Lens', id: '0xpeer' }, 'peer.lens');

        const [method, params, options] = request.mock.calls[0];
        expect(method).toBe(IframeBridgeMethod.DM_REQUEST_TIP);
        expect(params).toEqual({ identity: { source: 'Lens', id: '0xpeer' }, handle: 'peer.lens' });
        // A wallet approval routinely outlasts the bridge's three-minute default, and timing out
        // would strand a tip that settles on-chain with no message posted.
        expect(options.timeoutMs).toBeGreaterThan(3 * 60 * 1000);
    });

    test('reports ineligibility without touching the host when not embedded', async () => {
        // Standalone there is no host to tip through, so the menu explains itself instead of
        // looking like a dead button.
        await expect(requestTip({ source: 'Lens', id: '0xpeer' }, null)).resolves.toEqual({
            ineligible: true,
            reason: 'tips-disabled',
        });
        expect(request).not.toHaveBeenCalled();
    });

    test('passes the host verdict straight through', async () => {
        pretendEmbedded();
        request.mockResolvedValue({ ineligible: true, reason: 'self-tip' });

        await expect(requestTip({ source: 'Lens', id: '0xpeer' }, null)).resolves.toEqual({
            ineligible: true,
            reason: 'self-tip',
        });
    });
});

const PEER = { source: 'Lens', id: '0xpeer' };

describe('isHostAvailable', () => {
    test('reports whether there is a host to act through', () => {
        // Components need this to tell "the host declined" apart from "there is no host", so an
        // action that only exists through firefly.social can say so instead of doing nothing.
        expect(isHostAvailable()).toBe(false);

        pretendEmbedded();
        expect(isHostAvailable()).toBe(true);
    });
});

describe('getProfileRelation', () => {
    test('asks the host for the peer relation on the bridge default timeout', async () => {
        pretendEmbedded();
        request.mockResolvedValue({ following: true, muted: false });

        await expect(getProfileRelation(PEER, 'peer.lens')).resolves.toEqual({ following: true, muted: false });

        const [method, params, options] = request.mock.calls[0];
        expect(method).toBe(IframeBridgeMethod.DM_GET_PROFILE_RELATION);
        expect(params).toEqual({ identity: PEER, handle: 'peer.lens' });
        // A plain lookup needs no room for a person, so it keeps the default window.
        expect(options).toBeUndefined();
    });

    test('answers null instead of rejecting when the host cannot say', async () => {
        // The labels simply stay at their defaults; a failed relation is not worth a snackbar.
        pretendEmbedded();
        request.mockRejectedValue(new Error('no lens session'));

        await expect(getProfileRelation(PEER, null)).resolves.toBeNull();
    });

    test('answers null without touching the host when not embedded', async () => {
        await expect(getProfileRelation(PEER, null)).resolves.toBeNull();
        expect(request).not.toHaveBeenCalled();
    });
});

describe('toggleProfileFollow', () => {
    test('sends the state the menu is showing and gives the host time to sign', async () => {
        pretendEmbedded();
        request.mockResolvedValue({ following: true });

        await expect(toggleProfileFollow(PEER, 'peer.lens', false)).resolves.toEqual({ following: true });

        const [method, params, options] = request.mock.calls[0];
        expect(method).toBe(IframeBridgeMethod.DM_TOGGLE_FOLLOW);
        expect(params).toEqual({ identity: PEER, handle: 'peer.lens', currentlyFollowing: false });
        // A Lens follow can take the user through a wallet signature, which routinely outlasts the
        // bridge's three-minute default.
        expect(options.timeoutMs).toBeGreaterThan(3 * 60 * 1000);
    });

    test('passes the host null through — a login prompt is not a failure', async () => {
        pretendEmbedded();
        request.mockResolvedValue(null);

        await expect(toggleProfileFollow(PEER, null, true)).resolves.toBeNull();
    });

    test('rejects so the menu can report a genuine failure', async () => {
        pretendEmbedded();
        request.mockRejectedValue(new Error('lens said no'));

        await expect(toggleProfileFollow(PEER, null, false)).rejects.toThrow('lens said no');
    });

    test('answers null without touching the host when not embedded', async () => {
        await expect(toggleProfileFollow(PEER, null, false)).resolves.toBeNull();
        expect(request).not.toHaveBeenCalled();
    });
});

describe('toggleProfileMute', () => {
    test('sends the state the menu is showing and gives the host time to confirm', async () => {
        pretendEmbedded();
        request.mockResolvedValue({ muted: true });

        await expect(toggleProfileMute(PEER, 'peer.lens', false)).resolves.toEqual({ muted: true });

        const [method, params, options] = request.mock.calls[0];
        expect(method).toBe(IframeBridgeMethod.DM_TOGGLE_MUTE);
        expect(params).toEqual({ identity: PEER, handle: 'peer.lens', currentlyMuted: false });
        expect(options.timeoutMs).toBeGreaterThan(3 * 60 * 1000);
    });

    test('rejects so the menu can report a genuine failure', async () => {
        pretendEmbedded();
        request.mockRejectedValue(new Error('lens said no'));

        await expect(toggleProfileMute(PEER, null, true)).rejects.toThrow('lens said no');
    });

    test('answers null without touching the host when not embedded', async () => {
        await expect(toggleProfileMute(PEER, null, false)).resolves.toBeNull();
        expect(request).not.toHaveBeenCalled();
    });
});

describe('enqueueMessageFromError', () => {
    test('sends the error message with its technical detail alongside', () => {
        pretendEmbedded();

        enqueueMessageFromError(new Error('Orb said no'), 'Fallback copy.');

        const [method, params] = request.mock.calls[0];
        expect(method).toBe(IframeBridgeMethod.ENQUEUE_MESSAGE);
        expect(params.type).toBe('error');
        expect(params.message).toBe('Orb said no');
        expect(params.detail).toContain('Orb said no');
    });

    test('falls back to the supplied copy when the error carries no message', () => {
        pretendEmbedded();

        enqueueMessageFromError({ nope: true }, 'Fallback copy.');

        expect(request.mock.calls[0][1].message).toBe('Fallback copy.');
    });
});

describe('resolveHostPath', () => {
    test('recognises a link back to the host site and strips it to a route', () => {
        expect(resolveHostPath('https://localhost:3000/post/abc?x=1#top')).toBe('/post/abc?x=1#top');
    });

    test('returns null for another site, so the link is left to open in a new tab', () => {
        expect(resolveHostPath('https://example.com/post/abc')).toBeNull();
    });

    test('returns null for a non-http scheme', () => {
        // eslint-disable-next-line no-script-url -- the point of the assertion is that it is refused.
        expect(resolveHostPath('javascript:alert(1)')).toBeNull();
        expect(resolveHostPath('mailto:someone@example.com')).toBeNull();
    });
});
