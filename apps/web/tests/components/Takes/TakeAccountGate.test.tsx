// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    state: { profile: null as { profileId: string } | null, loading: false },
    lensProfile: null as { profileId: string } | null,
    isLogin: false,
    openLoginModal: vi.fn(),
    openLoginModalWithGuard: vi.fn(),
    autoLoginLensAccounts: vi.fn(),
}));

vi.mock('#/hooks/useFireflyLensProfile.js', () => ({ useFireflyLensProfile: () => mocks.state }));
vi.mock('#/hooks/useCurrentProfile.js', () => ({ useCurrentProfile: () => mocks.lensProfile }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => mocks.isLogin }));
vi.mock('#/controllers/openLoginModal.js', () => ({
    openLoginModal: mocks.openLoginModal,
    openLoginModalWithGuard: mocks.openLoginModalWithGuard,
}));
vi.mock('#/providers/lens/autoLoginLensAccounts.js', () => ({ autoLoginLensAccounts: mocks.autoLoginLensAccounts }));
vi.mock('#/libs/Logger.js', () => ({ logger: { warn: vi.fn() } }));
vi.mock('@lingui/react/macro', () => ({ Trans: ({ children }: { children: string }) => children }));

const { TakeAccountGate } = await import('#/components/Takes/TakeAccountGate.js');

function renderGate() {
    return render(
        <TakeAccountGate>
            <span>composer</span>
        </TakeAccountGate>,
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.state = { profile: null, loading: false };
    mocks.lensProfile = null;
    mocks.isLogin = false;
});

afterEach(cleanup);

describe('TakeAccountGate', () => {
    test('renders the composer with the Firefly Lens account', () => {
        mocks.state = { profile: { profileId: '0x01' }, loading: false };
        renderGate();
        expect(screen.getByText('composer')).toBeTruthy();
    });

    test('renders the composer with only an own Lens account', () => {
        mocks.lensProfile = { profileId: '0xaa' };
        renderGate();
        expect(screen.getByText('composer')).toBeTruthy();
    });

    test('renders the composer with an own Lens account while the Firefly one still loads', () => {
        mocks.state = { profile: null, loading: true };
        mocks.lensProfile = { profileId: '0xaa' };
        renderGate();
        expect(screen.getByText('composer')).toBeTruthy();
    });

    test('renders nothing while the Firefly Lens account loads and there is no own one', () => {
        mocks.state = { profile: null, loading: true };
        const { container } = renderGate();
        expect(container.innerHTML).toBe('');
    });

    test('signed out of Firefly: the prompt opens the Firefly login', () => {
        renderGate();
        expect(screen.queryByText('composer')).toBeNull();
        fireEvent.click(screen.getByRole('button'));
        expect(mocks.openLoginModalWithGuard).toHaveBeenCalledTimes(1);
        expect(mocks.autoLoginLensAccounts).not.toHaveBeenCalled();
    });

    test('signed in: logs in to Lens silently with Privy first', async () => {
        mocks.isLogin = true;
        mocks.autoLoginLensAccounts.mockResolvedValueOnce([{ profile: { profileId: '0xaa' } }]);
        renderGate();
        fireEvent.click(screen.getByRole('button'));
        await waitFor(() => expect(mocks.autoLoginLensAccounts).toHaveBeenCalledTimes(1));
        expect(mocks.openLoginModal).not.toHaveBeenCalled();
    });

    test('opens the Lens login modal when the Privy login finds no account', async () => {
        mocks.isLogin = true;
        mocks.autoLoginLensAccounts.mockResolvedValueOnce(undefined);
        renderGate();
        fireEvent.click(screen.getByRole('button'));
        await waitFor(() => expect(mocks.openLoginModal).toHaveBeenCalledWith({ source: 'Lens' }));
    });

    test('opens the Lens login modal when the Privy login fails', async () => {
        mocks.isLogin = true;
        mocks.autoLoginLensAccounts.mockRejectedValueOnce(new Error('boom'));
        renderGate();
        fireEvent.click(screen.getByRole('button'));
        await waitFor(() => expect(mocks.openLoginModal).toHaveBeenCalledWith({ source: 'Lens' }));
    });
});
