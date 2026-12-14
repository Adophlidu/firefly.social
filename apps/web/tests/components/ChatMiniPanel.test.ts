/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactElement, type ReactNode, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

const { push, refreshAiQuota, invalidateChatSessions, invalidateBookmarkedChatSessions, captureChatEntryClickEvent } =
    vi.hoisted(() => ({
        captureChatEntryClickEvent: vi.fn(),
        push: vi.fn(),
        refreshAiQuota: vi.fn(),
        invalidateChatSessions: vi.fn(),
        invalidateBookmarkedChatSessions: vi.fn(),
    }));

vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push }) }));
vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@dimensiondev/ui/MessageSourcesPanel', () => ({
    MessageSourcesPanel: ({ open, sources }: { open: boolean; sources: Array<{ url: string }> }) =>
        open ? createElement('div', { 'data-testid': 'sources' }, sources.length) : null,
}));
vi.mock('#/components/ChatCredentialsModal.js', () => ({
    ChatCredentialsModal: ({ open, provider }: { open: boolean; provider?: string }) =>
        open ? createElement('div', { 'data-testid': 'credentials' }, provider) : null,
}));
// The window shows on its first render instead of one painted frame later.
vi.mock('#/hooks/useHasPainted.js', () => ({ useHasPainted: () => true }));
vi.mock('#/providers/telemetry/captureClickEvent.js', () => ({ captureChatEntryClickEvent }));
vi.mock('#/hooks/useChatSessions.js', () => ({ invalidateChatSessions, invalidateBookmarkedChatSessions }));
vi.mock('#/hooks/useChatAccess.js', () => ({
    AI_QUOTA_INVALIDATE_EVENT: 'firefly-ai-quota-invalidate',
    refreshAiQuota,
    useAiQuota: () => ({ data: undefined }),
}));

import { ChatMiniPanel } from '#/components/ChatMiniPanel.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';
import { useChatPageContextStore } from '#/store/useChatPageContextStore.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';

const visible: DockPlacement = { type: 'panel', column: 1, left: 642, bottom: 92 };
const minimized: DockPlacement = { type: 'minimized' };
const tool = { name: '@firefly/social-post', payload: { id: '1' } };

interface PanelOverrides {
    placement?: DockPlacement;
    onMinimize?: () => void;
    onOpenFullChat?: () => void;
}

function panel(overrides: PanelOverrides = {}) {
    return createElement(ChatMiniPanel, {
        placement: visible,
        onMinimize: vi.fn(),
        onOpenFullChat: vi.fn(),
        ...overrides,
    });
}

/** jsdom runs no CSS transitions: end the window's slide-in, after which its frame loads. */
function finishSlideIn() {
    const section = document.querySelector('section');
    if (section) fireEvent.transitionEnd(section, { propertyName: 'transform' });
}

function renderPanel(element: ReactElement) {
    const result = render(element);
    finishSlideIn();
    return result;
}

function isFocusComposer(call: unknown[]) {
    return (call[0] as { type?: string } | undefined)?.type === 'focus-composer';
}

function frame() {
    return screen.getByTitle<HTMLIFrameElement>('Firefly Chat');
}

function spyOnFramePostMessage(target = frame()) {
    return vi.spyOn(target.contentWindow as Window, 'postMessage').mockImplementation(() => undefined);
}

function post(data: Record<string, unknown>, source: Window | null = frame().contentWindow) {
    act(() => {
        window.dispatchEvent(
            new MessageEvent('message', {
                data: { source: 'firefly-chat', ...data },
                origin: window.location.origin,
                source,
            }),
        );
    });
}

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    push.mockClear();
    refreshAiQuota.mockClear();
    invalidateChatSessions.mockClear();
    invalidateBookmarkedChatSessions.mockClear();
    captureChatEntryClickEvent.mockClear();
    useChatHandoffStore.setState({ handoff: null });
    useChatPageContextStore.setState({ context: null, entries: [] });
    resetDockStoreForTest();
});

describe('ChatMiniPanel', () => {
    test('embeds the compact chat with a spinner until it paints', () => {
        renderPanel(panel());

        expect(frame().getAttribute('src')).toBe('/chat-iframe?embedded=1&mini=1');
        expect(screen.getByRole('status')).toBeTruthy();

        post({ type: 'painted' });
        expect(screen.queryByRole('status')).toBeNull();
    });

    test('hands the pending Ask Firefly AI pick to the frame on compose-ready, once', () => {
        useChatHandoffStore.getState().set({ tool, prompt: 'Summarize this post', autoSend: true });
        renderPanel(panel());
        const postMessage = spyOnFramePostMessage();

        post({ type: 'compose-ready' });

        expect(postMessage).toHaveBeenCalledWith(
            { source: 'firefly-web', type: 'compose', tool, prompt: 'Summarize this post', autoSend: true },
            window.location.origin,
        );
        expect(useChatHandoffStore.getState().handoff).toBeNull();
    });

    test('keeps the blank chat hidden until the frame has applied the handoff', () => {
        useChatHandoffStore.getState().set({ tool, prompt: 'Summarize this post', autoSend: true });
        renderPanel(panel());
        spyOnFramePostMessage();

        post({ type: 'painted' });
        post({ type: 'compose-ready' });
        expect(screen.getByRole('status')).toBeTruthy();
        expect(frame().className).toContain('opacity-0');

        post({ type: 'compose-applied' });
        expect(screen.queryByRole('status')).toBeNull();
        expect(frame().className).not.toContain('opacity-0');
    });

    test('remounts the frame for a handoff that arrives after compose-ready', () => {
        renderPanel(panel());
        const first = frame();
        post({ type: 'compose-ready' });
        post({ type: 'session', sessionId: 'old-thread' });

        act(() => useChatHandoffStore.getState().set({ tool, autoSend: false }));

        const second = frame();
        expect(second).not.toBe(first);
        // The fresh frame takes it on its own compose-ready; the stale one is ignored.
        expect(useChatHandoffStore.getState().handoff).not.toBeNull();
        const postMessage = spyOnFramePostMessage(second);
        post({ type: 'compose-ready' }, second.contentWindow);
        expect(postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'compose', tool }),
            window.location.origin,
        );

        // The old thread is gone: Open full chat lands on a blank chat.
        fireEvent.click(screen.getByRole('button', { name: 'Open full chat' }));
        expect(push).toHaveBeenCalledWith('/chat');
    });

    test('leaves a still-loading frame to take a new handoff itself', () => {
        renderPanel(panel());
        const first = frame();

        act(() => useChatHandoffStore.getState().set({ tool, autoSend: false }));

        expect(frame()).toBe(first);
    });

    test('opens the full chat on the thread the frame reported, then hands over to it', () => {
        const onOpenFullChat = vi.fn();
        renderPanel(panel({ onOpenFullChat }));

        post({ type: 'session', sessionId: 'thread/1' });
        expect(invalidateChatSessions).toHaveBeenCalledOnce();

        fireEvent.click(screen.getByRole('button', { name: 'Open full chat' }));

        expect(push).toHaveBeenCalledWith('/chat/thread%2F1');
        expect(onOpenFullChat).toHaveBeenCalledOnce();
    });

    test('disables Open full chat while a first turn streams without a thread id', () => {
        renderPanel(panel());
        const button = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Open full chat' });

        post({ type: 'streaming', sessionId: '', streaming: true });
        expect(button().disabled).toBe(true);

        post({ type: 'session', sessionId: 'thread-1' });
        expect(button().disabled).toBe(false);
    });

    test('forgets the thread on new-chat and on the New chat button', () => {
        renderPanel(panel());
        const first = frame();

        post({ type: 'session', sessionId: 'thread-1' });
        post({ type: 'new-chat' });
        fireEvent.click(screen.getByRole('button', { name: 'Open full chat' }));
        expect(push).toHaveBeenLastCalledWith('/chat');

        post({ type: 'session', sessionId: 'thread-2' });
        fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
        expect(frame()).not.toBe(first);
        fireEvent.click(screen.getByRole('button', { name: 'Open full chat' }));
        expect(push).toHaveBeenLastCalledWith('/chat');
    });

    test('ignores messages from a frame it no longer shows, or from another origin', () => {
        renderPanel(panel());
        const stale = frame().contentWindow;
        fireEvent.click(screen.getByRole('button', { name: 'New chat' }));

        post({ type: 'session', sessionId: 'stale' }, stale);
        act(() => {
            window.dispatchEvent(
                new MessageEvent('message', {
                    data: { source: 'firefly-chat', type: 'session', sessionId: 'foreign' },
                    origin: 'https://evil.example',
                    source: frame().contentWindow,
                }),
            );
        });

        expect(invalidateChatSessions).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Open full chat' }));
        expect(push).toHaveBeenCalledWith('/chat');
    });

    test.each(['open-media-viewer', 'open-file-preview', 'open-artifacts', 'open-artifact-picker', 'open-history'])(
        'expands %s into the full chat at the same thread',
        (type) => {
            const onOpenFullChat = vi.fn();
            renderPanel(panel({ onOpenFullChat }));
            post({ type: 'session', sessionId: 'thread-1' });

            post({ type, url: 'https://example.com' });

            expect(push).toHaveBeenCalledWith('/chat/thread-1');
            expect(onOpenFullChat).toHaveBeenCalledOnce();
        },
    );

    test('ignores requests that belong to the full page', () => {
        const onOpenFullChat = vi.fn();
        renderPanel(panel({ onOpenFullChat }));

        for (const type of [
            'fullscreen',
            'incognito',
            'session-action',
            'sync-media-viewer-entries',
            'refresh-media-viewer',
            'close-media-viewer',
        ]) {
            post({ type, enabled: true });
        }

        expect(push).not.toHaveBeenCalled();
        expect(onOpenFullChat).not.toHaveBeenCalled();
    });

    test('opens settings on its page, sources and credentials over the window', () => {
        renderPanel(panel());

        post({ type: 'open-settings', section: 'redeem' });
        expect(push).toHaveBeenCalledWith('/chat/settings/redeem');

        post({ type: 'open-sources', sources: [{ url: 'https://example.com/a', title: 'A' }] });
        expect(screen.getByTestId('sources').textContent).toBe('1');

        post({ type: 'open-credentials', provider: 'github' });
        expect(screen.getByTestId('credentials').textContent).toBe('github');
    });

    test('publishes streaming status to the Dock badge and refreshes quota when the turn ends', () => {
        renderPanel(panel({ placement: minimized }));
        const postMessage = spyOnFramePostMessage();

        post({ type: 'streaming', sessionId: 'thread-1', streaming: true });
        expect(useDockStore.getState().chatBadge).toEqual({ isStreaming: true, hasUnreadReply: false });

        post({ type: 'streaming', sessionId: 'thread-1', streaming: false });
        expect(useDockStore.getState().chatBadge).toEqual({ isStreaming: false, hasUnreadReply: true });
        expect(refreshAiQuota).toHaveBeenCalledWith({ force: true });
        expect(postMessage).toHaveBeenCalledWith(
            { source: 'firefly-web', type: 'ai-quota-invalidate' },
            window.location.origin,
        );
    });

    test('marks a reply that ended while minimized with an unread flag until shown again', () => {
        const { rerender } = renderPanel(panel({ placement: minimized }));
        spyOnFramePostMessage();

        post({ type: 'streaming', sessionId: 'thread-1', streaming: true });
        expect(useDockStore.getState().chatBadge).toEqual({ isStreaming: true, hasUnreadReply: false });

        post({ type: 'streaming', sessionId: 'thread-1', streaming: false });
        expect(useDockStore.getState().chatBadge).toEqual({ isStreaming: false, hasUnreadReply: true });

        post({ type: 'streaming', sessionId: 'thread-1', streaming: true });
        expect(useDockStore.getState().chatBadge).toEqual({ isStreaming: true, hasUnreadReply: true });
        post({ type: 'streaming', sessionId: 'thread-1', streaming: false });
        expect(useDockStore.getState().chatBadge).toEqual({ isStreaming: false, hasUnreadReply: true });

        rerender(panel({ placement: visible }));
        expect(useDockStore.getState().chatBadge).toEqual({ isStreaming: false, hasUnreadReply: false });

        rerender(panel({ placement: minimized }));
        expect(useDockStore.getState().chatBadge).toEqual({ isStreaming: false, hasUnreadReply: false });
    });

    test('shows no unread flag for a reply that ended while the window was open', () => {
        const { rerender } = renderPanel(panel());
        spyOnFramePostMessage();

        post({ type: 'streaming', sessionId: 'thread-1', streaming: true });
        post({ type: 'streaming', sessionId: 'thread-1', streaming: false });
        rerender(panel({ placement: minimized }));

        expect(useDockStore.getState().chatBadge).toEqual({ isStreaming: false, hasUnreadReply: false });
    });

    test('drops the unread flag when the frame starts a new chat', () => {
        renderPanel(panel({ placement: minimized }));
        spyOnFramePostMessage();

        post({ type: 'streaming', sessionId: 'thread-1', streaming: true });
        post({ type: 'streaming', sessionId: 'thread-1', streaming: false });
        expect(useDockStore.getState().chatBadge.hasUnreadReply).toBe(true);

        post({ type: 'new-chat' });
        expect(useDockStore.getState().chatBadge.hasUnreadReply).toBe(false);
    });

    test('takes a streaming false with no turn before it for no finished turn', () => {
        renderPanel(panel({ placement: minimized }));
        const postMessage = spyOnFramePostMessage();

        post({ type: 'streaming', sessionId: '', streaming: false });
        post({ type: 'streaming', sessionId: 'thread-1', streaming: false });

        expect(refreshAiQuota).not.toHaveBeenCalled();
        expect(postMessage).not.toHaveBeenCalledWith(
            { source: 'firefly-web', type: 'ai-quota-invalidate' },
            window.location.origin,
        );

        // A real turn still ends once.
        post({ type: 'streaming', sessionId: 'thread-1', streaming: true });
        post({ type: 'streaming', sessionId: 'thread-1', streaming: false });
        post({ type: 'streaming', sessionId: 'thread-1', streaming: false });
        expect(refreshAiQuota).toHaveBeenCalledOnce();
    });

    test('has no Close in the expanded title bar, only New chat, Open full chat and Minimize', () => {
        renderPanel(panel());

        expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
        expect(screen.getByRole('button', { name: 'New chat' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Open full chat' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Minimize' })).toBeTruthy();
    });

    test('invalidates the session lists the frame changed', () => {
        renderPanel(panel());

        post({ type: 'sessions-changed' });
        post({ type: 'session-bookmarked' });

        expect(invalidateChatSessions).toHaveBeenCalledOnce();
        expect(invalidateBookmarkedChatSessions).toHaveBeenCalledTimes(2);
    });

    test('focuses the composer once the frame loads after an open', () => {
        renderPanel(panel());
        const postMessage = spyOnFramePostMessage();

        fireEvent.load(frame());

        expect(postMessage).toHaveBeenCalledWith(
            { source: 'firefly-web', type: 'focus-composer' },
            window.location.origin,
        );
        expect(document.activeElement).toBe(frame());
    });

    test('focuses the composer when restored from minimized', () => {
        function Host() {
            const [placement, setPlacement] = useState<DockPlacement>(minimized);
            return createElement(
                'div',
                null,
                createElement('button', { type: 'button', onClick: () => setPlacement(visible) }, 'Restore'),
                panel({ placement }),
            );
        }
        render(createElement(Host));
        fireEvent.load(frame());
        const postMessage = spyOnFramePostMessage();

        fireEvent.click(screen.getByRole('button', { name: 'Restore' }));

        expect(postMessage).toHaveBeenCalledWith(
            { source: 'firefly-web', type: 'focus-composer' },
            window.location.origin,
        );
    });

    test('leaves focus alone when transitioning from hidden without user restore', () => {
        const input = document.createElement('input');
        document.body.append(input);
        const { rerender } = renderPanel(panel());
        fireEvent.load(frame());
        rerender(panel({ placement: { type: 'hidden' } }));
        input.focus();
        const postMessage = spyOnFramePostMessage();

        rerender(panel());

        expect(postMessage.mock.calls.some(isFocusComposer)).toBe(false);
        expect(document.activeElement).toBe(input);
        input.remove();
    });

    test('does not focus a frame that finishes loading while minimized', () => {
        const { rerender } = renderPanel(panel());
        rerender(panel({ placement: minimized }));
        const postMessage = spyOnFramePostMessage();

        fireEvent.load(frame());
        expect(postMessage.mock.calls.some(isFocusComposer)).toBe(false);
    });

    test('keeps the frame mounted when minimized or hidden', () => {
        const { rerender } = renderPanel(panel());
        const before = frame();

        rerender(panel({ placement: minimized }));
        expect(frame()).toBe(before);
        expect(frame().tabIndex).toBe(-1);

        rerender(panel({ placement: { type: 'hidden' } }));
        expect(frame()).toBe(before);
    });

    describe('page context', () => {
        const tokenTool = { name: '@firefly/token-card', payload: { coingecko_id: 'ethereum', symbol: 'ETH' } };

        function isPageContext(call: unknown[]) {
            return (call[0] as { type?: string } | undefined)?.type === 'page-context';
        }

        test('answers the frame with the page entity', () => {
            useChatPageContextStore.getState().register({ kind: 'token', getTool: () => tokenTool });
            renderPanel(panel());
            const postMessage = spyOnFramePostMessage();

            post({ type: 'request-page-context' });

            expect(postMessage).toHaveBeenCalledWith(
                {
                    source: 'firefly-web',
                    type: 'page-context',
                    context: expect.objectContaining({
                        kind: 'token',
                        heading: 'Ask about ETH',
                        tool: tokenTool,
                    }),
                },
                window.location.origin,
            );
        });

        test('answers with no context on a page without an entity', () => {
            renderPanel(panel());
            const postMessage = spyOnFramePostMessage();

            post({ type: 'request-page-context' });

            expect(postMessage).toHaveBeenCalledWith(
                { source: 'firefly-web', type: 'page-context', context: null },
                window.location.origin,
            );
        });

        test('pushes the entity again when the page changes it, and null when it leaves', async () => {
            renderPanel(panel());
            const postMessage = spyOnFramePostMessage();

            let unregister = () => {};
            await act(async () => {
                unregister = useChatPageContextStore.getState().register({ kind: 'token', getTool: () => tokenTool });
            });
            expect(postMessage.mock.calls.filter(isPageContext).at(-1)?.[0]).toMatchObject({
                context: { kind: 'token' },
            });

            await act(async () => unregister());
            expect(postMessage.mock.calls.filter(isPageContext).at(-1)?.[0]).toEqual({
                source: 'firefly-web',
                type: 'page-context',
                context: null,
            });
        });

        test('pushes once for a route change, without an empty state in between', async () => {
            const unregister = useChatPageContextStore.getState().register({ kind: 'token', getTool: () => tokenTool });
            renderPanel(panel());
            const postMessage = spyOnFramePostMessage();

            // The old page's effects clean up before the new page's run, in the same commit.
            await act(async () => {
                unregister();
                useChatPageContextStore.getState().register({ kind: 'ownProfile' });
            });

            const pushes = postMessage.mock.calls.filter(isPageContext);
            expect(pushes).toHaveLength(1);
            expect(pushes[0][0]).toMatchObject({ context: { kind: 'ownProfile' } });
        });

        test('pushes a fresh card when the registered entity changes in place', async () => {
            let current = tokenTool;
            useChatPageContextStore.getState().register({ kind: 'token', getTool: () => current });
            renderPanel(panel());
            const postMessage = spyOnFramePostMessage();

            current = { name: '@firefly/token-card', payload: { coingecko_id: 'solana', symbol: 'SOL' } };
            await act(async () => useChatPageContextStore.getState().touch());

            expect(postMessage.mock.calls.filter(isPageContext).at(-1)?.[0]).toMatchObject({
                context: { kind: 'token', tool: current },
            });
        });

        test('records a picked starter prompt against the page entity', () => {
            useChatPageContextStore.getState().register({ kind: 'token', getTool: () => tokenTool });
            renderPanel(panel());

            post({ type: 'page-prompt-selected', index: 1 });
            expect(captureChatEntryClickEvent).toHaveBeenCalledWith('@firefly/token-card', 'starter:token:1');

            post({ type: 'page-prompt-selected', index: -1 });
            post({ type: 'page-prompt-selected', index: '2' });
            post({ type: 'page-prompt-selected', index: 3 });
            expect(captureChatEntryClickEvent).toHaveBeenCalledOnce();
        });

        test('records a card-less pick by its kind', () => {
            useChatPageContextStore.getState().register({ kind: 'ownProfile' });
            renderPanel(panel());

            post({ type: 'page-prompt-selected', index: 0 });

            expect(captureChatEntryClickEvent).toHaveBeenCalledWith('none', 'starter:ownProfile:0');
        });

        test('records nothing without a page entity', () => {
            renderPanel(panel());

            post({ type: 'page-prompt-selected', index: 0 });

            expect(captureChatEntryClickEvent).not.toHaveBeenCalled();
        });
    });
});
