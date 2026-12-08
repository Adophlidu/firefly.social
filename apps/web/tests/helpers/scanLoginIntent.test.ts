// @vitest-environment jsdom

import { beforeEach, describe, expect, test } from 'vitest';

import {
    isScanLoginFromThisBrowser,
    rememberScanLoginIntent,
    SCAN_LOGIN_INTENT_TTL_MS,
} from '#/helpers/scanLoginIntent.js';

const NOW = 1_700_000_000_000;

describe('scan login intent', () => {
    beforeEach(() => localStorage.clear());

    test('matches only the session this browser created, on every load', () => {
        rememberScanLoginIntent('own', NOW);

        expect(isScanLoginFromThisBrowser('own', NOW + 1000)).toBe(true);
        expect(isScanLoginFromThisBrowser('own', NOW + 2000)).toBe(true);
        expect(isScanLoginFromThisBrowser('other', NOW + 1000)).toBe(false);
    });

    test('nothing remembered, expired, or dated in the future does not match', () => {
        expect(isScanLoginFromThisBrowser('own', NOW)).toBe(false);

        rememberScanLoginIntent('own', NOW);
        expect(isScanLoginFromThisBrowser('own', NOW + SCAN_LOGIN_INTENT_TTL_MS + 1)).toBe(false);
        expect(isScanLoginFromThisBrowser('own', NOW - 1)).toBe(false);
    });

    test.each(['not json', 'null', '{}', '{"session":"own","startedAt":"soon"}'])('ignores %s', (value) => {
        localStorage.setItem('firefly:scan-login-intent', value);
        expect(isScanLoginFromThisBrowser('own', NOW)).toBe(false);
    });
});
