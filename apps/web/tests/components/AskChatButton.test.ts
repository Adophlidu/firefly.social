/// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';
import { createQueryClientWrapper } from '@tests/fixtures/queryClient.js';

import { AskChatButton } from '#/components/AskChatButton.js';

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

vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push: vi.fn() }) }));

vi.mock('#/hooks/useCurrentFireflyAccountUID.js', () => ({
    useCurrentFireflyAccountUID: () => (state.isLogin ? '42' : undefined),
}));

vi.mock('#/hooks/useIsLoginFirefly.js', () => ({
    useIsLoginFirefly: () => state.isLogin,
}));

vi.mock('#/components/MoreActionMenu.js', () => ({
    MoreActionMenu: ({ button, buttonProps }: { button?: ReactNode; buttonProps?: Record<string, unknown> }) =>
        createElement('button', { type: 'button', 'data-testid': 'ask-chat', ...buttonProps }, button),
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

function renderButton() {
    return render(
        createElement(AskChatButton, {
            kind: 'post',
            getTool: () => ({ name: '@firefly/social-post', payload: {} }),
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
