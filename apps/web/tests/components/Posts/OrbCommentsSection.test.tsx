// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    isLogin: false,
    openLoginModalWithGuard: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({ useSuspenseInfiniteQuery: () => ({ data: [] }) }));
vi.mock('@dimensiondev/ui/ClickableButton', () => ({
    ClickableButton: ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
        <button onClick={onClick}>{children}</button>
    ),
}));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: () => null }));
vi.mock('#/components/Posts/OrbCommentCell.js', () => ({ OrbCommentCell: () => null }));
vi.mock('#/components/Posts/OrbReplies.js', () => ({ OrbReplies: () => null }));
vi.mock('#/components/Takes/TakeCell.js', () => ({ TakeCell: () => null }));
vi.mock('#/components/Takes/hooks/useFilteredTakes.js', () => ({ useFilteredTakes: () => ({ data: [] }) }));
vi.mock('#/providers/lens/getLensPostsByLpt1Tags.js', () => ({ getLensPostsByLpt1Tags: vi.fn() }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: mocks.openLoginModalWithGuard }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => mocks.isLogin }));

const { OrbCommentsSection } = await import('#/components/Posts/OrbCommentsSection.js');

function renderSection(openCompose: () => void) {
    render(
        <OrbCommentsSection
            queryFilter={{ oneOf: ['ltp1'] }}
            queryScopeKey="scope"
            openCompose={openCompose}
            renderBadge={() => null}
            replyComposeOptions={() => ({})}
        />,
    );
    fireEvent.click(screen.getByText('Share your take…'));
}

afterEach(() => {
    cleanup();
    mocks.openLoginModalWithGuard.mockReset();
});

describe('OrbCommentsSection "Share your take…"', () => {
    test('signed out: opens the login modal, not the composer', () => {
        mocks.isLogin = false;
        const openCompose = vi.fn();
        renderSection(openCompose);
        expect(mocks.openLoginModalWithGuard).toHaveBeenCalledTimes(1);
        expect(openCompose).not.toHaveBeenCalled();
    });

    test('signed in: opens the composer', () => {
        mocks.isLogin = true;
        const openCompose = vi.fn();
        renderSection(openCompose);
        expect(openCompose).toHaveBeenCalledTimes(1);
        expect(mocks.openLoginModalWithGuard).not.toHaveBeenCalled();
    });
});
