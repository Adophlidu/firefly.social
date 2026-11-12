/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';

const state = vi.hoisted(() => ({ isLogin: false, isLoginFirefly: false, profilesReady: true }));

vi.mock('#/hooks/useIsLogin.js', () => ({ useIsLogin: () => state.isLogin }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => state.isLoginFirefly }));
vi.mock('#/hooks/usePersistedProfilesReady.js', () => ({
    usePersistedProfilesReady: () => state.profilesReady,
}));
vi.mock('#/components/DefaultRightSidebarContent.js', () => ({
    DefaultRightSidebarContent: ({ afterAd }: { afterAd?: ReactNode }) => (
        <div data-testid="default-aside">
            <div data-testid="ad" />
            {afterAd}
        </div>
    ),
}));
vi.mock('#/components/AsideAdvertisement.js', () => ({
    AsideAdvertisement: () => <div data-testid="ad" />,
}));
vi.mock('#/components/ProfileRightSidebar/SignedOutLoginCard.js', () => ({
    SignedOutLoginCard: () => <div data-testid="login-card" />,
}));

describe('ProfileRightSidebar', () => {
    beforeEach(() => {
        state.isLogin = false;
        state.isLoginFirefly = false;
        state.profilesReady = true;
    });

    afterEach(cleanup);

    test('shows the ad then the sign-in card to a signed-out visitor', () => {
        const { queryByTestId, getByTestId } = render(<ProfileRightSidebar />);
        expect(queryByTestId('default-aside')).toBeNull();
        expect(getByTestId('ad').compareDocumentPosition(getByTestId('login-card'))).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
    });

    test('shows the default aside to a signed-in user', () => {
        state.isLogin = true;
        const { queryByTestId } = render(<ProfileRightSidebar />);
        expect(queryByTestId('default-aside')).not.toBeNull();
        expect(queryByTestId('login-card')).toBeNull();
    });

    test('treats a Firefly session without a social profile as signed in', () => {
        state.isLoginFirefly = true;
        const { queryByTestId } = render(<ProfileRightSidebar withDefaultContent />);
        expect(queryByTestId('default-aside')).not.toBeNull();
        expect(queryByTestId('login-card')).toBeNull();
    });

    test('renders both behind the session hint markers while the session is unknown', () => {
        state.profilesReady = false;
        const { getByTestId } = render(<ProfileRightSidebar />);
        expect(getByTestId('default-aside').closest('[data-session-only]')).not.toBeNull();
        expect(getByTestId('login-card').closest('[data-signed-out-only]')).not.toBeNull();
    });

    test('keeps the default aside next to the card for a visitor when asked to', () => {
        const { getByTestId } = render(<ProfileRightSidebar withDefaultContent />);
        const card = getByTestId('login-card');
        // Right below the ad, never above it.
        expect(card.parentElement?.previousElementSibling).toBe(getByTestId('ad'));
        expect(getByTestId('default-aside').contains(card)).toBe(true);
    });

    test('never hides the default aside behind a session marker when kept', () => {
        state.profilesReady = false;
        const { getByTestId } = render(<ProfileRightSidebar withDefaultContent />);
        expect(getByTestId('default-aside').closest('[data-session-only]')).toBeNull();
        expect(getByTestId('login-card').closest('[data-signed-out-only]')).not.toBeNull();
    });

    test('drops the card for a signed-in user when the default aside is kept', () => {
        state.isLogin = true;
        const { queryByTestId } = render(<ProfileRightSidebar withDefaultContent />);
        expect(queryByTestId('default-aside')).not.toBeNull();
        expect(queryByTestId('login-card')).toBeNull();
    });

    test('gives everyone the default aside when disabled', () => {
        const { queryByTestId } = render(<ProfileRightSidebar enabled={false} />);
        expect(queryByTestId('default-aside')).not.toBeNull();
        expect(queryByTestId('login-card')).toBeNull();
    });
});
