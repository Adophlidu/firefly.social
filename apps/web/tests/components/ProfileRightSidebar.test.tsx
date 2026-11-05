/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';

const state = vi.hoisted(() => ({ isLogin: false, profilesReady: true }));

vi.mock('#/hooks/useIsLogin.js', () => ({ useIsLogin: () => state.isLogin }));
vi.mock('#/hooks/usePersistedProfilesReady.js', () => ({
    usePersistedProfilesReady: () => state.profilesReady,
}));
vi.mock('#/components/DefaultRightSidebarContent.js', () => ({
    DefaultRightSidebarContent: () => <div data-testid="default-aside" />,
}));
vi.mock('#/components/ProfileRightSidebar/SignedOutLoginCard.js', () => ({
    SignedOutLoginCard: () => <div data-testid="login-card" />,
}));

describe('ProfileRightSidebar', () => {
    beforeEach(() => {
        state.isLogin = false;
        state.profilesReady = true;
    });

    afterEach(cleanup);

    test('shows the sign-in card to a signed-out visitor', () => {
        const { queryByTestId } = render(<ProfileRightSidebar />);
        expect(queryByTestId('login-card')).not.toBeNull();
        expect(queryByTestId('default-aside')).toBeNull();
    });

    test('shows the default aside to a signed-in user', () => {
        state.isLogin = true;
        const { queryByTestId } = render(<ProfileRightSidebar />);
        expect(queryByTestId('default-aside')).not.toBeNull();
        expect(queryByTestId('login-card')).toBeNull();
    });

    test('renders both behind the session hint markers while the session is unknown', () => {
        state.profilesReady = false;
        const { getByTestId } = render(<ProfileRightSidebar />);
        expect(getByTestId('default-aside').closest('[data-session-only]')).not.toBeNull();
        expect(getByTestId('login-card').closest('[data-signed-out-only]')).not.toBeNull();
    });
});
