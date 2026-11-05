// @vitest-environment jsdom

import { AsyncStatus } from '@dimensiondev/enums';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const state = vi.hoisted(() => ({
    search: '',
    status: 'idle',
    holder: { session: null as { profileId: string } | null },
    replace: vi.fn(),
    addAccount: vi.fn(),
    bindOrRestoreFireflySession: vi.fn(),
    enqueueWarningMessage: vi.fn(),
}));

vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ replace: state.replace }),
}));
vi.mock('next/navigation.js', () => ({
    useSearchParams: () => new URLSearchParams(state.search),
}));
vi.mock('@dimensiondev/assets/logo-full.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/ui/Loading', () => ({ Loading: () => null }));
vi.mock('@dimensiondev/ui/ActionButton', () => ({
    ActionButton: ({ children, onClick }: { children: ReactNode; onClick: () => void }) =>
        createElement('button', { onClick }, children),
}));
vi.mock('#/components/OpenFireflyAppButton.js', () => ({ OpenFireflyAppButton: () => null }));
vi.mock('#/helpers/createDummyProfile.js', () => ({ createDummyProfileFromThirdPartySession: () => ({}) }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueForbiddenMessage: vi.fn(),
    enqueueMessageFromError: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
    enqueueWarningMessage: state.enqueueWarningMessage,
}));
vi.mock('#/helpers/isSameSession.js', () => ({ isSameSession: () => false }));
vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated: () => true }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: state.holder }));
vi.mock('#/providers/third-party/Session.js', () => ({
    ThirdPartySession: class {
        constructor(
            public type: string,
            public profileId: string,
            public token: string,
        ) {}
    },
}));
vi.mock('#/services/account.js', () => ({ addAccount: state.addAccount }));
vi.mock('#/services/bindOrRestoreFireflySession.js', () => ({
    bindOrRestoreFireflySession: state.bindOrRestoreFireflySession,
}));
vi.mock('#/services/resolveSignupReturnPath.js', () => ({ resolveSignupReturnPath: () => '/' }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { use: { status: () => state.status } },
}));
vi.mock('#/store/useProfileStore/useThirdPartyProfileStore.js', () => ({
    useThirdPartyProfileStore: { getState: () => ({ accounts: [] }) },
}));

import Page from '#/app/[locale]/(whiteboard)/(internal)/telegram/login/page.js';
import { rememberTelegramAuthIntent } from '#/helpers/telegramAuthIntent.js';

const STORAGE_KEY = 'firefly:telegram-auth-intent';

function renderCallback() {
    return render(createElement(Page));
}

/** Lets the page's async effect run as far as it can. */
async function settle() {
    await new Promise((resolve) => setTimeout(resolve, 20));
}

describe('Telegram login callback page', () => {
    beforeEach(() => {
        localStorage.clear();
        state.search = 'os=web&token=telegram-token';
        state.status = AsyncStatus.Idle;
        state.holder.session = null;
        state.replace.mockReset();
        state.addAccount.mockReset().mockResolvedValue(true);
        state.bindOrRestoreFireflySession.mockReset().mockResolvedValue({});
        state.enqueueWarningMessage.mockReset();
    });
    afterEach(cleanup);

    test('signed in: a link this browser did not ask for is not bound', async () => {
        state.holder.session = { profileId: 'account-1' };
        renderCallback();

        await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/'));
        expect(state.enqueueWarningMessage).toHaveBeenCalledTimes(1);
        expect(state.bindOrRestoreFireflySession).not.toHaveBeenCalled();
        expect(state.addAccount).not.toHaveBeenCalled();
    });

    test('signed in: a request from another account is not bound', async () => {
        rememberTelegramAuthIntent('account-2');
        state.holder.session = { profileId: 'account-1' };
        renderCallback();

        await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/'));
        expect(state.bindOrRestoreFireflySession).not.toHaveBeenCalled();
        expect(state.addAccount).not.toHaveBeenCalled();
    });

    test('signed in: the account that asked still has to press the button before binding', async () => {
        rememberTelegramAuthIntent('account-1');
        state.holder.session = { profileId: 'account-1' };
        const view = renderCallback();

        // The intent check passes, but nothing is bound until the visitor acts.
        await view.findByText('Connect Telegram?');
        expect(state.bindOrRestoreFireflySession).not.toHaveBeenCalled();

        fireEvent.click(view.getByText('Continue'));

        await waitFor(() => expect(state.addAccount).toHaveBeenCalledTimes(1));
        expect(state.bindOrRestoreFireflySession).toHaveBeenCalledWith(
            expect.objectContaining({ token: 'telegram-token' }),
        );
        expect(state.enqueueWarningMessage).not.toHaveBeenCalled();
        expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    test('signed out: a request from this browser still needs a click to sign in', async () => {
        rememberTelegramAuthIntent(null);
        const view = renderCallback();

        await view.findByText('Sign in with Telegram?');
        expect(state.addAccount).not.toHaveBeenCalled();

        fireEvent.click(view.getByText('Continue'));
        await waitFor(() => expect(state.addAccount).toHaveBeenCalledTimes(1));
    });

    test('signed out: a link this browser did not ask for waits for the visitor', async () => {
        const view = renderCallback();

        await view.findByText('Sign in with Telegram?');
        await settle();
        expect(state.bindOrRestoreFireflySession).not.toHaveBeenCalled();
        expect(state.addAccount).not.toHaveBeenCalled();
        expect(state.replace).not.toHaveBeenCalled();
    });

    test('signed out: cancelling the prompt leaves without signing in', async () => {
        const view = renderCallback();

        fireEvent.click(await view.findByText('Cancel'));

        await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/'));
        expect(state.bindOrRestoreFireflySession).not.toHaveBeenCalled();
        expect(state.addAccount).not.toHaveBeenCalled();
    });

    test('signed out: continuing the prompt signs in', async () => {
        const view = renderCallback();

        fireEvent.click(await view.findByText('Continue'));

        await waitFor(() => expect(state.addAccount).toHaveBeenCalledTimes(1));
        expect(state.bindOrRestoreFireflySession).toHaveBeenCalledWith(
            expect.objectContaining({ token: 'telegram-token' }),
        );
    });

    test('a session that appears while the prompt is open turns Continue into a refusal', async () => {
        const view = renderCallback();
        const button = await view.findByText('Continue');

        state.holder.session = { profileId: 'account-1' };
        fireEvent.click(button);

        await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/'));
        expect(state.enqueueWarningMessage).toHaveBeenCalledTimes(1);
        expect(state.bindOrRestoreFireflySession).not.toHaveBeenCalled();
        expect(state.addAccount).not.toHaveBeenCalled();
    });

    test('nothing is decided before the Firefly session has been restored', async () => {
        rememberTelegramAuthIntent(null);
        state.status = AsyncStatus.Pending;
        renderCallback();

        await settle();
        expect(state.addAccount).not.toHaveBeenCalled();
        expect(state.replace).not.toHaveBeenCalled();
        expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    });
});
