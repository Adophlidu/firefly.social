// @vitest-environment jsdom

import { UserRejectionError } from '@dimensiondev/utils/error';
import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CardsAccountGuard } from '#/components/Cards/CardsAccountGuard.js';

import { mount } from './render.js';

const mocks = vi.hoisted(() => ({
    account: { isReady: false, isLoading: false, isError: false, refetch: vi.fn() },
    ensureAccount: vi.fn(),
    status: 'idle' as string,
}));

vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({ useRenaissAccount: () => mocks.account }));
vi.mock('#/hooks/cards/useEnsureRenaissAccount.js', () => ({
    useEnsureRenaissAccount: () => ({ ensureAccount: mocks.ensureAccount, status: mocks.status, error: null }),
}));
vi.mock('#/components/NavigationBar.js', () => ({
    NavigationBar: ({ children }: { children?: React.ReactNode }) => createElement('nav', null, children),
}));
vi.mock('#/components/FireflyWallet/AccountIcon.js', () => ({ CardsAccountIcon: () => null }));

let view: ReturnType<typeof mount> | undefined;

beforeEach(() => {
    mocks.account = { isReady: false, isLoading: false, isError: false, refetch: vi.fn() };
    mocks.status = 'idle';
    mocks.ensureAccount.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
    view?.unmount();
    view = undefined;
});

function render() {
    view = mount(createElement(CardsAccountGuard, null, createElement('p', null, 'cards content')));
    return view.container;
}

const flush = () => act(async () => {});

describe('CardsAccountGuard', () => {
    it('renders the page once the account is ready', () => {
        mocks.account.isReady = true;
        expect(render().textContent).toContain('cards content');
    });

    it('shows a loading panel while the account is read', () => {
        mocks.account.isLoading = true;
        const container = render();
        expect(container.textContent).not.toContain('cards content');
        expect(container.textContent).not.toContain('Connect');
    });

    it('offers Connect without an account and creates it on click', async () => {
        const container = render();
        expect(container.textContent).toContain('Connect to create your Cards account');
        const button = container.querySelector('button');
        expect(button?.textContent).toBe('Connect');

        act(() => button?.click());
        await flush();
        expect(mocks.ensureAccount).toHaveBeenCalledTimes(1);
        expect(container.querySelector('[role="alert"]')).toBeNull();
    });

    it('shows the setup while connecting', () => {
        mocks.status = 'polling';
        const container = render();
        expect(container.textContent).toContain('Setting up your Cards account…');
        expect(container.querySelector('button')).toBeNull();
    });

    it('reports a failed Connect with a retry, but stays quiet on a dismissed PIN prompt', async () => {
        mocks.ensureAccount.mockRejectedValueOnce(new UserRejectionError('cancelled'));
        const container = render();
        act(() => container.querySelector('button')?.click());
        await flush();
        expect(container.querySelector('[role="alert"]')).toBeNull();

        mocks.ensureAccount.mockRejectedValueOnce(new Error('boom'));
        act(() => container.querySelector('button')?.click());
        await flush();
        expect(container.querySelector('[role="alert"]')?.textContent).toContain('Unable to create your Cards account');
        expect(container.querySelector('button')?.textContent).toBe('Try again');
    });

    it('retries the account read when it failed', () => {
        mocks.account.isError = true;
        const container = render();
        expect(container.querySelector('[role="alert"]')?.textContent).toContain('Unable to load your Cards account');
        act(() => container.querySelector('button')?.click());
        expect(mocks.account.refetch).toHaveBeenCalledTimes(1);
    });
});
