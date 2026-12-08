// @vitest-environment jsdom

import { AsyncStatus } from '@dimensiondev/enums';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createElement, type ReactNode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const state = vi.hoisted(() => ({
    status: 'idle',
    replace: vi.fn(),
    poll: vi.fn(),
}));

vi.mock('@bprogress/next', () => ({ useRouter: () => ({ replace: state.replace }) }));
vi.mock('@dimensiondev/assets/logo.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/logo-full.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/ui/ActionButton', () => ({
    ActionButton: ({ children, onClick }: { children: ReactNode; onClick: () => void }) =>
        createElement('button', { onClick }, children),
}));
vi.mock('#/helpers/getSignupRedirectPath.js', () => ({ getSignupRedirectPath: () => '/' }));
vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated: () => true }));
vi.mock('#/hooks/usePollingAppScanLogin.js', () => ({ usePollingAppScanLogin: state.poll }));
vi.mock('#/services/resolveSignupReturnPath.js', () => ({
    resolveSignupReturnPath: (fallback: string) => fallback,
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { use: { status: () => state.status } },
}));

import Page from '#/app/[locale]/(whiteboard)/(internal)/redirect/login/scan/[session]/[otp]/page.js';
import { rememberScanLoginIntent } from '#/helpers/scanLoginIntent.js';

async function renderPage() {
    const params = Promise.resolve({ session: 'session-1', otp: '012345' });
    let view!: ReturnType<typeof render>;
    await act(async () => {
        view = render(createElement(Suspense, null, createElement(Page, { params, children: null })));
    });
    return view;
}

function hasPolled() {
    return state.poll.mock.calls.some(([, , options]) => options.enabled);
}

describe('app scan login page', () => {
    beforeEach(() => {
        localStorage.clear();
        state.status = AsyncStatus.Idle;
        state.replace.mockReset();
        state.poll.mockReset();
    });
    afterEach(cleanup);

    test('a session from this browser signs in without a question', async () => {
        rememberScanLoginIntent('session-1');
        const view = await renderPage();

        expect(view.queryByText('Continue')).toBeNull();
        expect(hasPolled()).toBe(true);
    });

    test('any other session is not polled until the visitor continues', async () => {
        rememberScanLoginIntent('session-2');
        const view = await renderPage();

        expect(hasPolled()).toBe(false);
        fireEvent.click(view.getByText('Continue'));
        expect(hasPolled()).toBe(true);
        expect(view.queryByText('Continue')).toBeNull();
    });

    test('cancelling leaves without signing in', async () => {
        const view = await renderPage();
        fireEvent.click(view.getByText('Cancel'));

        expect(hasPolled()).toBe(false);
        expect(state.replace).toHaveBeenCalledWith('/signup');
    });

    test('nothing is asked or polled before the Firefly session is restored', async () => {
        state.status = AsyncStatus.Pending;
        const view = await renderPage();

        expect(view.queryByText('Continue')).toBeNull();
        expect(hasPolled()).toBe(false);
    });
});
