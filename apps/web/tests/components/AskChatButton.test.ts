/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';
import { createQueryClientWrapper } from '@tests/fixtures/queryClient.js';

import { AskChatButton } from '#/components/AskChatButton.js';
import { captureChatEntryClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { useChatPageContextStore } from '#/store/useChatPageContextStore.js';

const { push, openChatMiniWindow } = vi.hoisted(() => ({
    push: vi.fn(),
    openChatMiniWindow: vi.fn((_handoff: unknown) => true),
}));

const { state, getQuota, listeners, getSnapshot, resetSnapshot } = vi.hoisted(() => {
    const state = {
        isProduction: true,
        chat: 'enabled',
        isLogin: false,
        totalCredits: '0',
    };
    const listeners = new Set<() => void>();
    type Snapshot = {
        quota: { totalCredits: string; remainingCredits: string; usedCredits: string } | null;
        redemptions: null;
        error: null;
        isLoading: boolean;
        quotaUpdatedAt: number | null;
        redemptionsUpdatedAt: null;
    };
    let snapshot: Snapshot = {
        quota: null,
        redemptions: null,
        error: null,
        isLoading: false,
        quotaUpdatedAt: null,
        redemptionsUpdatedAt: null,
    };
    const getSnapshot = () => snapshot;
    const resetSnapshot = () => {
        snapshot = {
            quota: null,
            redemptions: null,
            error: null,
            isLoading: false,
            quotaUpdatedAt: null,
            redemptionsUpdatedAt: null,
        };
    };
    const getQuota = vi.fn(async () => {
        const quota = {
            totalCredits: state.totalCredits,
            remainingCredits: state.totalCredits,
            usedCredits: '0',
        };
        // New object so useSyncExternalStore sees a changed snapshot.
        snapshot = {
            ...snapshot,
            quota,
            quotaUpdatedAt: Date.now(),
        };
        for (const listener of listeners) listener();
        return quota;
    });
    return { state, getQuota, listeners, getSnapshot, resetSnapshot };
});

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));

vi.mock('@dimensiondev/constants', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/constants')>()),
    get IS_PRODUCTION() {
        return state.isProduction;
    },
}));

vi.mock('@dimensiondev/envs/web', () => ({
    envs: {
        external: {
            get NEXT_PUBLIC_CHAT() {
                return state.chat;
            },
        },
    },
}));

vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push }) }));

vi.mock('#/controllers/openChatMiniWindow.js', () => ({ openChatMiniWindow }));

vi.mock('#/hooks/useCurrentFireflyAccountUID.js', () => ({
    useCurrentFireflyAccountUID: () => (state.isLogin ? '42' : undefined),
}));

vi.mock('#/hooks/useIsLoginFirefly.js', () => ({
    useIsLoginFirefly: () => state.isLogin,
}));

// The menu renders its items inline so a test can pick one.
vi.mock('#/components/MoreActionMenu.js', () => ({
    MoreActionMenu: ({
        button,
        buttonProps,
        children,
    }: {
        button?: ReactNode;
        buttonProps?: Record<string, unknown>;
        children?: ReactNode;
    }) =>
        createElement(
            'div',
            null,
            createElement('button', { type: 'button', 'data-testid': 'ask-chat', ...buttonProps }, button),
            children,
        ),
}));

vi.mock('@headlessui/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@headlessui/react')>()),
    MenuItem: ({ children }: { children: (bag: { close: () => void }) => ReactNode }) => children({ close: () => {} }),
}));

vi.mock('@dimensiondev/ui/MenuGroup', () => ({
    MenuGroup: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
}));

vi.mock('@dimensiondev/ui/MenuButton', () => ({
    MenuButton: ({ children, onClick }: { children?: ReactNode; onClick?: () => void }) =>
        createElement('button', { type: 'button', onClick }, children),
}));

vi.mock('#/providers/telemetry/captureClickEvent.js', () => ({ captureChatEntryClickEvent: vi.fn() }));

vi.mock('#/providers/firefly/agent/aiQuotaClient.js', () => ({
    aiQuotaClient: {
        getQuota,
        getRedemptions: vi.fn(),
        peekQuota: () => getSnapshot().quota,
        getSnapshot,
        subscribe: (listener: () => void) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    },
}));

function renderButton(props: { pageContext?: boolean; getTool?: () => { name: string; payload: object } } = {}) {
    return render(
        createElement(AskChatButton, {
            kind: 'post',
            getTool: () => ({ name: '@firefly/social-post', payload: {} }),
            ...props,
        }),
        { wrapper: createQueryClientWrapper() },
    );
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    listeners.clear();
    resetSnapshot();
    state.isProduction = true;
    state.chat = 'enabled';
    state.isLogin = false;
    state.totalCredits = '0';
    openChatMiniWindow.mockImplementation(() => true);
    useChatHandoffStore.setState({ handoff: null });
    useChatPageContextStore.setState({ context: null, entries: [] });
});

describe('AskChatButton visibility', () => {
    test('shows once the account has been granted AI quota', async () => {
        state.isLogin = true;
        state.totalCredits = '100';
        renderButton();
        expect(await screen.findByTestId('ask-chat')).not.toBeNull();
    });

    test('names the trigger after the action, not the shared "More" default', async () => {
        state.isLogin = true;
        state.totalCredits = '100';
        renderButton();
        expect((await screen.findByTestId('ask-chat')).getAttribute('aria-label')).toBe('Ask Firefly AI');
    });

    test('hides for an account without quota, outside production too', async () => {
        state.isProduction = false;
        state.isLogin = true;
        renderButton();
        await waitFor(() => expect(getQuota).toHaveBeenCalled());
        expect(screen.queryByTestId('ask-chat')).toBeNull();
    });

    test('hides for a signed-out account without asking for the quota', () => {
        state.totalCredits = '100';
        renderButton();
        expect(screen.queryByTestId('ask-chat')).toBeNull();
        expect(getQuota).not.toHaveBeenCalled();
    });

    test('hides when chat is disabled for the deployment', () => {
        state.isLogin = true;
        state.totalCredits = '100';
        state.chat = 'disabled';
        renderButton();
        expect(screen.queryByTestId('ask-chat')).toBeNull();
        expect(getQuota).not.toHaveBeenCalled();
    });
});

describe('AskChatButton picks', () => {
    const tool = { name: '@firefly/social-post', payload: {} };

    async function pick(name: string) {
        state.isLogin = true;
        state.totalCredits = '100';
        renderButton();
        fireEvent.click(await screen.findByRole('button', { name }));
    }

    test('opens a preset in the docked window and stays on the page', async () => {
        await pick('Summarize this post');

        expect(openChatMiniWindow).toHaveBeenCalledWith({ tool, prompt: 'Summarize this post', autoSend: true });
        expect(push).not.toHaveBeenCalled();
        expect(captureChatEntryClickEvent).toHaveBeenCalledWith(tool.name, '0');
    });

    test('falls back to the full chat page where the window cannot open', async () => {
        openChatMiniWindow.mockImplementation(() => false);

        await pick('Ask anything…');

        expect(useChatHandoffStore.getState().handoff).toEqual({ tool, prompt: undefined, autoSend: false });
        expect(push).toHaveBeenCalledWith('/chat');
        expect(captureChatEntryClickEvent).toHaveBeenCalledWith(tool.name, 'custom');
    });
});

describe('AskChatButton page context', () => {
    test('registers the page entity while mounted, with the latest card', async () => {
        state.isLogin = true;
        state.totalCredits = '100';
        const { rerender, unmount } = renderButton({ pageContext: true });
        await screen.findByTestId('ask-chat');

        expect(useChatPageContextStore.getState().context?.kind).toBe('post');

        rerender(
            createElement(AskChatButton, {
                kind: 'post',
                pageContext: true,
                getTool: () => ({ name: '@firefly/social-post', payload: { id: '2' } }),
            }),
        );
        expect(useChatPageContextStore.getState().context?.getTool?.().payload).toEqual({ id: '2' });
        expect(useChatPageContextStore.getState().entries).toHaveLength(1);

        unmount();
        expect(useChatPageContextStore.getState().context).toBeNull();
    });

    test('signals a changed card without registering again', async () => {
        state.isLogin = true;
        state.totalCredits = '100';
        const tool = { name: '@firefly/social-post', payload: { id: '1' } };
        const { rerender } = renderButton({ pageContext: true, getTool: () => tool });
        await screen.findByTestId('ask-chat');
        const { revision, context } = useChatPageContextStore.getState();

        // Same card, new closure: nothing to tell the window.
        rerender(createElement(AskChatButton, { kind: 'post', pageContext: true, getTool: () => ({ ...tool }) }));
        expect(useChatPageContextStore.getState().revision).toBe(revision);

        rerender(
            createElement(AskChatButton, {
                kind: 'post',
                pageContext: true,
                getTool: () => ({ name: '@firefly/social-post', payload: { id: 'another' } }),
            }),
        );
        expect(useChatPageContextStore.getState().revision).toBe(revision + 1);
        expect(useChatPageContextStore.getState().context).toBe(context);
    });

    test('registers nothing without opting in', async () => {
        state.isLogin = true;
        state.totalCredits = '100';
        renderButton();
        await screen.findByTestId('ask-chat');

        expect(useChatPageContextStore.getState().context).toBeNull();
    });

    test('registers nothing without chat access', () => {
        state.chat = 'disabled';
        renderButton({ pageContext: true });

        expect(useChatPageContextStore.getState().context).toBeNull();
    });
});
