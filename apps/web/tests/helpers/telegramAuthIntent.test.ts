// @vitest-environment jsdom

import { beforeEach, describe, expect, test } from 'vitest';

import {
    consumeTelegramAuthIntent,
    rememberTelegramAuthIntent,
    resolveTelegramCallbackAction,
    TELEGRAM_AUTH_INTENT_TTL_MS,
} from '#/helpers/telegramAuthIntent.js';

const STORAGE_KEY = 'firefly:telegram-auth-intent';
const NOW = 1_700_000_000_000;

describe('telegram auth intent', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    test('a remembered intent is returned once', () => {
        rememberTelegramAuthIntent('account-1', NOW);

        expect(consumeTelegramAuthIntent(NOW + 1000)).toEqual({ accountId: 'account-1', startedAt: NOW });
        expect(consumeTelegramAuthIntent(NOW + 1000)).toBeNull();
    });

    test('a signed-out request keeps a null account', () => {
        rememberTelegramAuthIntent(null, NOW);

        expect(consumeTelegramAuthIntent(NOW)).toEqual({ accountId: null, startedAt: NOW });
    });

    test('nothing remembered means no intent', () => {
        expect(consumeTelegramAuthIntent(NOW)).toBeNull();
    });

    test('an intent older than the TTL is dropped and removed', () => {
        rememberTelegramAuthIntent(null, NOW);

        expect(consumeTelegramAuthIntent(NOW + TELEGRAM_AUTH_INTENT_TTL_MS + 1)).toBeNull();
        expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    test('an intent dated in the future is dropped', () => {
        rememberTelegramAuthIntent(null, NOW + 60_000);

        expect(consumeTelegramAuthIntent(NOW)).toBeNull();
    });

    test.each(['not json', '{}', '{"startedAt":"soon","accountId":null}', `{"startedAt":${NOW},"accountId":1}`])(
        'a malformed value %s is dropped and removed',
        (value) => {
            localStorage.setItem(STORAGE_KEY, value);

            expect(consumeTelegramAuthIntent(NOW)).toBeNull();
            expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
        },
    );
});

describe('resolveTelegramCallbackAction', () => {
    const signedOutIntent = { accountId: null, startedAt: NOW };
    const accountIntent = { accountId: 'account-1', startedAt: NOW };

    test('signed in: binds only for the account that asked', () => {
        expect(resolveTelegramCallbackAction(accountIntent, 'account-1')).toBe('proceed');
    });

    test('signed in: a link nobody here asked for is refused', () => {
        expect(resolveTelegramCallbackAction(null, 'account-1')).toBe('reject');
    });

    test('signed in: a request from another account is refused', () => {
        expect(resolveTelegramCallbackAction(accountIntent, 'account-2')).toBe('reject');
    });

    test('signed in: a request made while signed out is refused', () => {
        expect(resolveTelegramCallbackAction(signedOutIntent, 'account-1')).toBe('reject');
    });

    test('signed out: signs in for a request from this browser', () => {
        expect(resolveTelegramCallbackAction(signedOutIntent, null)).toBe('proceed');
    });

    test('signed out: a link nobody here asked for needs the visitor to confirm', () => {
        expect(resolveTelegramCallbackAction(null, null)).toBe('confirm');
    });

    test('signed out: a bind request whose account has since signed out needs the visitor to confirm', () => {
        expect(resolveTelegramCallbackAction(accountIntent, null)).toBe('confirm');
    });
});
