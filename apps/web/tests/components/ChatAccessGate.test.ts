/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatAccessGate } from '#/components/ChatAccessGate.js';

const { access } = vi.hoisted(() => ({
    access: {
        current: {
            isLogin: true,
            hasAccess: false,
            isLoading: false,
            error: undefined as Error | undefined,
            isRetrying: false,
            retry: vi.fn(async () => ({})),
        },
    },
}));

vi.mock('@lingui/react/macro', () => createLinguiMacroMock());
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('next/navigation.js', () => ({ usePathname: () => '/chat' }));
vi.mock('#/hooks/useChatAccess.js', () => ({ useChatAccess: () => access.current }));
vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated: () => true }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({ useFireflyProfileStore: {} }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: vi.fn() }));
vi.mock('#/components/AmbientBackground.js', () => ({ AmbientBackground: () => null }));
vi.mock('#/components/ChatAccessPlaceholder.js', () => ({ ChatAccessPlaceholder: () => null }));
vi.mock('#/components/ChatInviteCodeModal.js', () => ({
    CHAT_GATE_CARD_CLASS_NAME: '',
    ChatInviteCodeModal: () => createElement('div', null, 'invite modal'),
}));
vi.mock('#/components/ChatRedeemCodeFromUrl.js', () => ({
    ChatRedeemCodeFromUrl: ({ code }: { code: string }) => createElement('div', null, `redeeming ${code}`),
}));

async function renderGate(url: string) {
    window.history.replaceState(null, '', url);
    render(createElement(ChatAccessGate, null, createElement('div', null, 'chat')));
    await act(async () => {});
}

beforeEach(() => {
    access.current = { ...access.current, isLoading: false, error: undefined, hasAccess: false };
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ChatAccessGate', () => {
    test('redeems a link code without waiting for the quota', async () => {
        access.current = { ...access.current, isLoading: true };
        await renderGate('/chat?code=L3SGTC');

        expect(screen.getByText('redeeming L3SGTC')).toBeTruthy();
        expect(window.location.search).toBe('');
    });

    test('offers a retry when the quota cannot be loaded', async () => {
        access.current = { ...access.current, error: new TypeError('Failed to fetch') };
        await renderGate('/chat');

        expect(screen.queryByRole('status')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
        expect(access.current.retry).toHaveBeenCalledTimes(1);
    });

    test('shows chat once the quota grants access', async () => {
        access.current = { ...access.current, hasAccess: true };
        await renderGate('/chat');

        expect(screen.getByText('chat')).toBeTruthy();
    });
});
