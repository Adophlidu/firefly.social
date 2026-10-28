/// @vitest-environment jsdom

import { PageRoute, SignupStep } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test } from 'vitest';

import {
    rememberAuthReturnPath,
    rememberSignupReturnStep,
    resolveSignupReturnPath,
} from '#/services/resolveSignupReturnPath.js';
import { useSignupFlowStore } from '#/store/useSignupFlowStore.js';

describe('resolveSignupReturnPath', () => {
    beforeEach(() => {
        useSignupFlowStore.getState().reset();
        window.history.replaceState(null, '', '/signup?step=login_social_platform');
    });

    test('goes home when no signup step is pending', () => {
        expect(resolveSignupReturnPath()).toBe(PageRoute.Home);
    });

    test('uses the fallback the caller passes when no signup step is pending', () => {
        expect(resolveSignupReturnPath('/signup?next=%2Fposts')).toBe('/signup?next=%2Fposts');
    });

    test('returns to the pending signup step once', () => {
        rememberSignupReturnStep(SignupStep.AddEmail);

        expect(resolveSignupReturnPath()).toBe('/signup?step=add_email');
        expect(resolveSignupReturnPath()).toBe(PageRoute.Home);
    });

    test('keeps the page the flow will return to', () => {
        window.history.replaceState(null, '', '/signup?step=login_social_platform&next=%2Fposts%3Ftab%3Dnfts');

        rememberSignupReturnStep(SignupStep.ConnectAccounts);

        expect(resolveSignupReturnPath()).toBe('/signup?step=connect_accounts&next=%2Fposts%3Ftab%3Dnfts');
    });

    test('returns once to a page outside /signup', () => {
        rememberAuthReturnPath('/chat/wrun_01?x=1');

        expect(resolveSignupReturnPath()).toBe('/chat/wrun_01?x=1');
        expect(resolveSignupReturnPath()).toBe(PageRoute.Home);
    });

    test('forgets a remembered step when the next login has none', () => {
        rememberSignupReturnStep(SignupStep.AddEmail);
        rememberSignupReturnStep(undefined);

        expect(resolveSignupReturnPath()).toBe(PageRoute.Home);
    });
});

describe('useSignupFlowStore', () => {
    beforeEach(() => {
        useSignupFlowStore.getState().reset();
    });

    test('start() keeps progress for the same account and resets it for another', () => {
        const store = useSignupFlowStore.getState();
        store.start('a', true);
        store.markShown(SignupStep.AddEmail);
        store.markShown(SignupStep.AddEmail);
        store.start('a', false);

        expect(useSignupFlowStore.getState()).toMatchObject({ accountId: 'a', isNew: true, shown: ['add_email'] });

        store.start('b', false);
        expect(useSignupFlowStore.getState()).toMatchObject({ accountId: 'b', isNew: false, shown: [] });
    });

    test('backTo() forgets the target step and everything shown after it', () => {
        const store = useSignupFlowStore.getState();
        store.start('a', false);
        store.markShown(SignupStep.AddEmail);
        store.markShown(SignupStep.ConnectAccounts);
        store.markShown(SignupStep.CreateAccountForm);

        store.backTo(SignupStep.ConnectAccounts);
        expect(useSignupFlowStore.getState().shown).toEqual([SignupStep.AddEmail]);

        store.backTo(SignupStep.Success);
        expect(useSignupFlowStore.getState().shown).toEqual([SignupStep.AddEmail]);
    });

    test('setReturnPath() only keeps a same-origin path', () => {
        const store = useSignupFlowStore.getState();
        store.setReturnPath('https://evil.example');
        expect(useSignupFlowStore.getState().returnPath).toBeNull();
        store.setReturnPath('//evil.example');
        expect(useSignupFlowStore.getState().returnPath).toBeNull();
        store.setReturnPath('/signup?step=add_email');
        expect(useSignupFlowStore.getState().returnPath).toBe('/signup?step=add_email');
    });
});
