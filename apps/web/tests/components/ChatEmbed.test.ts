/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push }) }));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/hooks/useChatSessions.js', () => ({ invalidateChatSessions: vi.fn() }));
vi.mock('#/components/ChatHistoryDrawer.js', () => ({ ChatHistoryDrawer: () => null }));
vi.mock('#/components/ChatCredentialsModal.js', () => ({ ChatCredentialsModal: () => null }));
vi.mock('#/components/MediaViewerPanel.js', () => ({ MediaViewerPanel: () => null }));
vi.mock('#/store/useMediaViewerStore.js', () => {
    const noop = () => {};
    return {
        useMediaViewerStore: {
            use: {
                open: () => noop,
                close: () => noop,
                reset: () => noop,
                refresh: () => noop,
                setEntries: () => noop,
                isOpen: () => false,
            },
            getState: () => ({ isOpen: false }),
        },
    };
});

import { ChatEmbed } from '#/components/ChatEmbed.js';

function renderEmbed(sessionId?: string) {
    const result = render(createElement(ChatEmbed, { sessionId }));
    return { frame: screen.getByTitle('Firefly Chat') as HTMLIFrameElement, ...result };
}

afterEach(() => {
    cleanup();
    push.mockClear();
});

// apps/chat is a separate deployment behind the /chat-iframe proxy, so the
// iframe sits blank until its document loads — the host covers that gap.
describe('ChatEmbed loading state', () => {
    test('shows a spinner until the iframe document loads', () => {
        const { frame } = renderEmbed();
        expect(screen.getByRole('status')).toBeTruthy();

        fireEvent.load(frame);
        expect(screen.queryByRole('status')).toBeNull();
    });

    test('hides the spinner once the iframe reports its shell painted, before load', () => {
        const { frame } = renderEmbed();
        expect(screen.getByRole('status')).toBeTruthy();

        act(() => {
            window.dispatchEvent(
                new MessageEvent('message', {
                    data: { source: 'firefly-chat', type: 'painted' },
                    origin: window.location.origin,
                    source: frame.contentWindow,
                }),
            );
        });
        expect(screen.queryByRole('status')).toBeNull();
    });

    test('brings the spinner back when a session switch remounts the iframe', () => {
        const { frame, rerender } = renderEmbed('session-a');
        fireEvent.load(frame);
        expect(screen.queryByRole('status')).toBeNull();

        rerender(createElement(ChatEmbed, { sessionId: 'session-b' }));
        const nextFrame = screen.getByTitle('Firefly Chat');
        expect(nextFrame).not.toBe(frame);
        expect(nextFrame.getAttribute('src')).toBe('/chat-iframe/session-b');
        expect(screen.getByRole('status')).toBeTruthy();

        fireEvent.load(nextFrame);
        expect(screen.queryByRole('status')).toBeNull();
    });
});

describe('ChatEmbed new chat', () => {
    test('asks the iframe to drop a thread that never received a session id', () => {
        const { frame } = renderEmbed();
        const postMessage = vi.spyOn(frame.contentWindow!, 'postMessage');

        window.dispatchEvent(new Event('firefly-chat-reset'));

        expect(postMessage).toHaveBeenCalledWith({ source: 'firefly-web', type: 'reset-chat' }, window.location.origin);
        expect(frame.getAttribute('src')).toBe('/chat-iframe');
        expect(push).not.toHaveBeenCalled();
    });
});
