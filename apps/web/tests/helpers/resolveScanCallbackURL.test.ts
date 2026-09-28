// @vitest-environment jsdom

import { afterEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/envs/web', () => ({ SITE_URL: 'https://firefly.social' }));

import { resolveScanCallbackURL } from '#/helpers/resolveScanCallbackURL.js';

function visit(path: string) {
    history.replaceState(null, '', path);
}

describe('resolveScanCallbackURL', () => {
    afterEach(() => {
        visit('/');
    });

    test('points at the scan callback page on the current origin', () => {
        visit('/signup?step=login-social-platform');
        expect(resolveScanCallbackURL('sess-1', '012345')).toBe(`${location.origin}/redirect/login/scan/sess-1/012345`);
    });

    test('carries the ?next= the signup page was opened with', () => {
        visit('/signup?next=%2Fnotifications%3Ftab%3Dall&step=welcome');
        expect(resolveScanCallbackURL('sess-1', '012345')).toBe(
            `${location.origin}/redirect/login/scan/sess-1/012345?next=%2Fnotifications%3Ftab%3Dall`,
        );
    });

    test('returns to the page the login modal was opened on', () => {
        visit('/post/farcaster/1?source=farcaster');
        expect(resolveScanCallbackURL('sess-1', '012345')).toBe(
            `${location.origin}/redirect/login/scan/sess-1/012345?next=%2Fpost%2Ffarcaster%2F1%3Fsource%3Dfarcaster`,
        );
    });

    test('drops an unsafe ?next= instead of forwarding it', () => {
        visit('/signup?next=https%3A%2F%2Fevil.example%2F');
        expect(resolveScanCallbackURL('sess-1', '012345')).toBe(`${location.origin}/redirect/login/scan/sess-1/012345`);
    });
});
