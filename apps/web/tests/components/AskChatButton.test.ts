/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';
import { createQueryClientWrapper } from '@tests/fixtures/queryClient.js';

import { AskChatButton } from '#/components/AskChatButton.js';
import { CHAT_WHITELIST_UID_SET } from '#/constants/chatWhitelist.js';

const { state } = vi.hoisted(() => ({
    state: {
        isProduction: true,
        chat: 'enabled',
        fireflyUID: undefined as string | undefined,
    },
}));

const WHITELISTED_UID = CHAT_WHITELIST_UID_SET.values().next().value as string;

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
    useCurrentFireflyAccountUID: () => state.fireflyUID,
}));

vi.mock('#/components/MoreActionMenu.js', () => ({
    MoreActionMenu: ({ button }: { button?: ReactNode }) =>
        createElement('button', { type: 'button', 'data-testid': 'ask-chat' }, button),
}));

vi.mock('#/providers/telemetry/captureClickEvent.js', () => ({ captureChatEntryClickEvent: vi.fn() }));

vi.mock('#/libs/ChatAccessApi.js', () => ({
    getChatAccess: vi.fn(async () => ({ whitelisted: false })),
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
    state.isProduction = true;
    state.chat = 'enabled';
    state.fireflyUID = undefined;
});

describe('AskChatButton visibility', () => {
    test('hides for a non-whitelisted account outside production too (staging)', () => {
        state.isProduction = false;
        state.fireflyUID = 'not-whitelisted-uid';
        renderButton();
        expect(screen.queryByTestId('ask-chat')).toBeNull();
    });

    test('shows for a whitelisted account on production', () => {
        state.fireflyUID = WHITELISTED_UID;
        renderButton();
        expect(screen.queryByTestId('ask-chat')).not.toBeNull();
    });

    test('hides for a non-whitelisted or signed-out account on production', () => {
        state.fireflyUID = 'not-whitelisted-uid';
        renderButton();
        expect(screen.queryByTestId('ask-chat')).toBeNull();
        cleanup();

        state.fireflyUID = undefined;
        renderButton();
        expect(screen.queryByTestId('ask-chat')).toBeNull();
    });

    test('hides when chat is disabled for the deployment', () => {
        state.fireflyUID = WHITELISTED_UID;
        state.chat = 'disabled';
        renderButton();
        expect(screen.queryByTestId('ask-chat')).toBeNull();
    });
});
