/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    editorFocus: vi.fn(),
    editorUpdate: vi.fn(),
    registerRootListener: vi.fn(() => () => {}),
    avatarProps: [] as Array<{ linkable?: boolean }>,
    owner: 'inline:other' as string | null,
    takeOverComposeSession: vi.fn(),
    restoreComposeSession: vi.fn(() => false),
    parkComposeSession: vi.fn(),
    releaseComposeSession: vi.fn(),
    listeners: new Set<(state: { owner: string | null }, prev: { owner: string | null }) => void>(),
}));

vi.mock('@lexical/react/LexicalComposer.js', () => ({
    LexicalComposer: ({ children }: { children: ReactNode }) => createElement('div', null, children),
}));
vi.mock('@lexical/react/LexicalComposerContext.js', () => ({
    useLexicalComposerContext: () => [
        {
            focus: mocks.editorFocus,
            update: mocks.editorUpdate,
            registerRootListener: mocks.registerRootListener,
        },
    ],
}));
vi.mock('@tanstack/react-router', () => ({
    RouterProvider: () =>
        createElement(
            'div',
            null,
            createElement(
                'a',
                { href: '/profile/farcaster/alice', onClick: (event: MouseEvent) => event.preventDefault() },
                'Active Avatar',
            ),
            createElement('span', null, 'Editor area'),
        ),
}));
vi.mock('lexical', () => ({
    $getRoot: () => ({ clear: vi.fn() }),
}));
vi.mock('#/components/Compose/applyComposeOpenProps.js', () => ({
    applyComposeOpenProps: vi.fn(),
}));
vi.mock('#/components/Compose/composerConfig.js', () => ({
    composerConfig: {},
}));
vi.mock('#/components/Compose/hooks/useSetEditorContent.js', () => ({
    useSetEditorContent: () => vi.fn(),
}));
vi.mock('#/components/Compose/InlineComposeBody.js', () => ({
    INLINE_COMPOSE_ACTIONS_ATTRIBUTE: 'data-inline-compose-actions',
}));
vi.mock('#/components/Compose/InlineComposeRouter.js', () => ({
    createInlineComposeRouter: () => ({ navigate: vi.fn() }),
}));
vi.mock('#/components/Compose/InlineComposeAvatar.js', () => ({
    InlineComposeAvatar: (props: { linkable?: boolean }) => {
        mocks.avatarProps.push(props);
        return props.linkable === false
            ? createElement('img', { alt: 'Avatar' })
            : createElement(
                  'a',
                  { href: '/profile/farcaster/alice', onClick: (event: MouseEvent) => event.preventDefault() },
                  createElement('img', { alt: 'Avatar' }),
              );
    },
}));
vi.mock('#/store/useComposeScheduleStore.js', () => ({
    useComposeScheduleStateStore: {
        getState: () => ({ resetScheduleState: vi.fn() }),
    },
}));
vi.mock('#/store/useComposeStore.js', () => ({
    useComposeStateStore: {
        getState: () => ({
            clear: vi.fn(),
            updateTakeTags: vi.fn(),
            updateTakeAttributes: vi.fn(),
        }),
    },
}));
vi.mock('#/store/useComposeSessionStore.js', () => {
    const useComposeSessionStore = Object.assign(
        (selector: (state: { owner: string | null }) => unknown) => selector({ owner: mocks.owner }),
        {
            getState: () => ({ owner: mocks.owner }),
            subscribe: (listener: (state: { owner: string | null }, prev: { owner: string | null }) => void) => {
                mocks.listeners.add(listener);
                return () => mocks.listeners.delete(listener);
            },
        },
    );
    return {
        COMPOSE_MODAL_OWNER: 'modal',
        useComposeSessionStore,
        parkComposeSession: mocks.parkComposeSession,
        releaseComposeSession: mocks.releaseComposeSession,
        restoreComposeSession: mocks.restoreComposeSession,
        takeOverComposeSession: mocks.takeOverComposeSession,
    };
});

const { InlineCompose } = await import('#/components/Compose/InlineCompose.js');

const OPEN_PROPS = { type: 'compose' as const };

afterEach(cleanup);

beforeEach(() => {
    mocks.editorFocus.mockReset();
    mocks.editorUpdate.mockReset();
    mocks.registerRootListener.mockReset().mockReturnValue(() => {});
    mocks.takeOverComposeSession.mockReset();
    mocks.restoreComposeSession.mockReset().mockReturnValue(false);
    mocks.parkComposeSession.mockReset();
    mocks.releaseComposeSession.mockReset();
    mocks.avatarProps = [];
    mocks.owner = 'inline:other';
    mocks.listeners.clear();
});

describe('InlineCompose avatar link interaction', () => {
    test('renders a non-linkable avatar inside the signed-out button prompt', () => {
        const onRequireLogin = vi.fn();
        render(
            createElement(InlineCompose, {
                isLogin: false,
                onRequireLogin,
                openProps: OPEN_PROPS,
                placeholder: 'Sign in to post',
            }),
        );

        expect(mocks.avatarProps.at(-1)?.linkable).toBe(false);
        const button = screen.getByRole('button', { name: /Sign in to post/ });
        expect(button.querySelector('a')).toBeNull();
        fireEvent.click(button);
        expect(onRequireLogin).toHaveBeenCalledTimes(1);
    });

    test('does not claim the session when pressing or focusing the avatar link while inactive', () => {
        render(
            createElement(InlineCompose, {
                isLogin: true,
                openProps: OPEN_PROPS,
                placeholder: "What's happening...",
            }),
        );

        const avatar = screen.getByAltText('Avatar');
        const link = screen.getByRole('link', { name: 'Avatar' });

        fireEvent.pointerDown(avatar);
        fireEvent.focus(link);
        fireEvent.click(avatar);

        expect(mocks.takeOverComposeSession).not.toHaveBeenCalled();
        expect(mocks.registerRootListener).not.toHaveBeenCalled();
        expect(mocks.editorFocus).not.toHaveBeenCalled();
    });

    test('still claims the session when pressing the placeholder while inactive', () => {
        render(
            createElement(InlineCompose, {
                isLogin: true,
                openProps: OPEN_PROPS,
                placeholder: "What's happening...",
            }),
        );

        fireEvent.pointerDown(screen.getByText("What's happening..."));

        expect(mocks.takeOverComposeSession).toHaveBeenCalledTimes(1);
        expect(mocks.registerRootListener).toHaveBeenCalledTimes(1);
    });

    test('does not focus the editor when clicking a link while active', () => {
        mocks.owner = null;
        mocks.takeOverComposeSession.mockImplementation((owner: string) => {
            mocks.owner = owner;
        });

        const { rerender } = render(
            createElement(InlineCompose, {
                isLogin: true,
                openProps: OPEN_PROPS,
                placeholder: "What's happening...",
            }),
        );
        // Pass a fresh openProps identity so React.memo re-renders with the claimed mock store owner.
        rerender(
            createElement(InlineCompose, {
                isLogin: true,
                openProps: { type: 'compose' as const },
                placeholder: "What's happening...",
            }),
        );

        fireEvent.click(screen.getByRole('link', { name: 'Active Avatar' }));
        expect(mocks.editorFocus).not.toHaveBeenCalled();

        fireEvent.click(screen.getByText('Editor area'));
        expect(mocks.editorFocus).toHaveBeenCalledTimes(1);
    });
});
