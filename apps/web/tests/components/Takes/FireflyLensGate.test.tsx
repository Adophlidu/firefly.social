// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    state: { profile: null as { profileId: string } | null, loading: false },
    isLogin: false,
    openLoginModalWithGuard: vi.fn(),
    activateFireflyLensAccount: vi.fn(),
    enqueueErrorMessage: vi.fn(),
}));

vi.mock('#/hooks/useFireflyLensProfile.js', () => ({ useFireflyLensProfile: () => mocks.state }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => mocks.isLogin }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: mocks.openLoginModalWithGuard }));
vi.mock('#/services/activateFireflyLensAccount.js', () => ({
    activateFireflyLensAccount: mocks.activateFireflyLensAccount,
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueErrorMessage: mocks.enqueueErrorMessage }));
vi.mock('@lingui/react/macro', () => ({ Trans: ({ children }: { children: string }) => children }));

const { FireflyLensGate } = await import('#/components/Takes/FireflyLensGate.js');

function renderGate() {
    return render(
        <FireflyLensGate>
            <span>composer</span>
        </FireflyLensGate>,
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.state = { profile: null, loading: false };
    mocks.isLogin = false;
});

afterEach(cleanup);

describe('FireflyLensGate', () => {
    test('renders the composer once the account exists', () => {
        mocks.state = { profile: { profileId: '0x01' }, loading: false };
        renderGate();
        expect(screen.getByText('composer')).toBeTruthy();
    });

    test('renders nothing while the account loads', () => {
        mocks.state = { profile: null, loading: true };
        const { container } = renderGate();
        expect(container.innerHTML).toBe('');
    });

    test('signed out: the prompt opens the Firefly login', () => {
        renderGate();
        expect(screen.queryByText('composer')).toBeNull();
        fireEvent.click(screen.getByRole('button'));
        expect(mocks.openLoginModalWithGuard).toHaveBeenCalledTimes(1);
        expect(mocks.activateFireflyLensAccount).not.toHaveBeenCalled();
    });

    test('signed in without the account: the prompt creates it', async () => {
        mocks.isLogin = true;
        mocks.activateFireflyLensAccount.mockResolvedValueOnce(undefined);
        renderGate();
        fireEvent.click(screen.getByRole('button'));
        await waitFor(() => expect(mocks.activateFireflyLensAccount).toHaveBeenCalledTimes(1));
        expect(mocks.openLoginModalWithGuard).not.toHaveBeenCalled();
    });

    test('a failed creation shows an error', async () => {
        mocks.isLogin = true;
        mocks.activateFireflyLensAccount.mockRejectedValueOnce(new Error('boom'));
        renderGate();
        fireEvent.click(screen.getByRole('button'));
        await waitFor(() => expect(mocks.enqueueErrorMessage).toHaveBeenCalledTimes(1));
    });
});
