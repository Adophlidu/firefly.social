/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { push, openMediaViewer, refreshAiQuota, aiQuota } = vi.hoisted(() => ({
    push: vi.fn(),
    openMediaViewer: vi.fn(),
    refreshAiQuota: vi.fn(),
    aiQuota: { data: undefined as unknown },
}));
vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push }) }));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/hooks/useChatSessions.js', () => ({ invalidateChatSessions: vi.fn() }));
vi.mock('#/components/ChatHistoryDrawer.js', () => ({ ChatHistoryDrawer: () => null }));
vi.mock('#/components/ChatCredentialsModal.js', () => ({ ChatCredentialsModal: () => null }));
vi.mock('#/components/ChatSettingsModal.js', () => ({
    ChatSettingsModal: ({ open, initialSection }: { open: boolean; initialSection?: string }) =>
        open ? `settings-open${initialSection ? `:${initialSection}` : ''}` : null,
}));
vi.mock('#/hooks/useChatAccess.js', () => ({
    AI_QUOTA_INVALIDATE_EVENT: 'firefly-ai-quota-invalidate',
    refreshAiQuota,
    useAiQuota: () => aiQuota,
}));
vi.mock('#/components/MediaViewerPanel.js', () => ({ MediaViewerPanel: () => null }));
vi.mock('#/store/useMediaViewerStore.js', () => {
    const noop = () => {};
    return {
        useMediaViewerStore: {
            use: {
                open: () => openMediaViewer,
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
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';

function renderEmbed(sessionId?: string) {
    const result = render(createElement(ChatEmbed, { sessionId }));
    return { frame: screen.getByTitle('Firefly Chat') as HTMLIFrameElement, ...result };
}

afterEach(() => {
    cleanup();
    push.mockClear();
    openMediaViewer.mockClear();
    refreshAiQuota.mockClear();
    aiQuota.data = undefined;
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
        expect(nextFrame.getAttribute('src')).toBe('/chat-iframe/session-b?embedded=1');
        expect(screen.getByRole('status')).toBeTruthy();

        fireEvent.load(nextFrame);
        expect(screen.queryByRole('status')).toBeNull();
    });
});

describe('ChatEmbed share', () => {
    test('points the iframe at the public share route', () => {
        render(createElement(ChatEmbed, { shareId: 'kJ3nShareIdxxxxxxxxxx' }));
        expect(screen.getByTitle('Firefly Chat').getAttribute('src')).toBe('/chat-iframe/share/kJ3nShareIdxxxxxxxxxx');
    });
});

describe('ChatEmbed artifacts', () => {
    function post(frame: HTMLIFrameElement, data: Record<string, unknown>) {
        act(() => {
            window.dispatchEvent(
                new MessageEvent('message', {
                    data: { source: 'firefly-chat', ...data },
                    origin: window.location.origin,
                    source: frame.contentWindow,
                }),
            );
        });
    }

    test('points the iframe at the artifacts page', () => {
        render(createElement(ChatEmbed, { view: 'artifacts' }));
        expect(screen.getByTitle('Firefly Chat').getAttribute('src')).toBe('/chat-iframe/artifacts?embedded=1');
    });

    test('opens the artifacts page from a chat', () => {
        const { frame } = renderEmbed();
        post(frame, { type: 'open-artifacts' });
        expect(push).toHaveBeenCalledWith('/chat/artifacts');
    });

    test('hands a library file to a new chat', () => {
        render(createElement(ChatEmbed, { view: 'artifacts' }));
        const frame = screen.getByTitle('Firefly Chat') as HTMLIFrameElement;
        const artifact = { artifactId: 'a1', version: 2, filename: 'q3.xlsx', mediaType: 'application/x' };
        post(frame, { type: 'open-chat', artifact });
        expect(useChatHandoffStore.getState().take()).toEqual({ artifact });
        expect(push).toHaveBeenCalledWith('/chat');
    });
});

describe('ChatEmbed new chat', () => {
    test('asks the iframe to drop a thread that never received a session id', () => {
        const { frame } = renderEmbed();
        const postMessage = vi.spyOn(frame.contentWindow!, 'postMessage');

        window.dispatchEvent(new Event('firefly-chat-reset'));

        expect(postMessage).toHaveBeenCalledWith({ source: 'firefly-web', type: 'reset-chat' }, window.location.origin);
        expect(frame.getAttribute('src')).toBe('/chat-iframe?embedded=1');
        expect(push).not.toHaveBeenCalled();
    });
});

describe('ChatEmbed file preview', () => {
    const blobUrl = `blob:${window.location.origin}/6f1c2b4e`;

    function post(frame: HTMLIFrameElement, data: Record<string, unknown>, origin = window.location.origin) {
        act(() => {
            window.dispatchEvent(
                new MessageEvent('message', {
                    data: { source: 'firefly-chat', type: 'open-file-preview', ...data },
                    origin,
                    source: frame.contentWindow,
                }),
            );
        });
    }

    test('opens a same-origin blob attachment with its kind', () => {
        const { frame } = renderEmbed();
        post(frame, { url: blobUrl, title: 'report.pdf', kind: 'pdf' });
        expect(openMediaViewer).toHaveBeenCalledWith({ url: blobUrl, title: 'report.pdf', fileKind: 'pdf' });
    });

    test('opens a library HTML file as an html preview', () => {
        const { frame } = renderEmbed();
        post(frame, { url: blobUrl, title: 'Dashboard', kind: 'html' });
        expect(openMediaViewer).toHaveBeenCalledWith({ url: blobUrl, title: 'Dashboard', fileKind: 'html' });
    });

    test('ignores foreign URLs, unknown kinds and other origins', () => {
        const { frame } = renderEmbed();
        post(frame, { url: 'blob:https://evil.example/6f1c', title: 'x', kind: 'pdf' });
        post(frame, { url: 'https://sb-1.vercel.run/page', title: 'x', kind: 'pdf' });
        post(frame, { url: 'data:text/html,<script>alert(1)</script>', title: 'x', kind: 'text' });
        post(frame, { url: blobUrl, title: 'x', kind: 'external' });
        post(frame, { url: { toString: () => blobUrl }, title: 'x', kind: 'pdf' });
        post(frame, { url: blobUrl, title: 'x', kind: 'pdf' }, 'https://evil.example');
        expect(openMediaViewer).not.toHaveBeenCalled();
    });

    test('keeps open-media-viewer limited to sandbox previews', () => {
        const { frame } = renderEmbed();
        act(() => {
            window.dispatchEvent(
                new MessageEvent('message', {
                    data: { source: 'firefly-chat', type: 'open-media-viewer', url: blobUrl, title: 'x' },
                    origin: window.location.origin,
                    source: frame.contentWindow,
                }),
            );
        });
        expect(openMediaViewer).not.toHaveBeenCalled();
    });
});

describe('ChatEmbed settings and usage', () => {
    function post(frame: HTMLIFrameElement, data: Record<string, unknown>) {
        act(() => {
            window.dispatchEvent(
                new MessageEvent('message', {
                    data: { source: 'firefly-chat', ...data },
                    origin: window.location.origin,
                    source: frame.contentWindow,
                }),
            );
        });
    }

    test('opens the settings modal on request', () => {
        const { frame } = renderEmbed();
        expect(screen.queryByText('settings-open')).toBeNull();

        post(frame, { type: 'open-settings' });
        expect(screen.getByText('settings-open')).toBeTruthy();
    });

    test('opens the settings modal on Redeem when the iframe asks for it', () => {
        const { frame } = renderEmbed();

        post(frame, { type: 'open-settings', section: 'redeem' });
        expect(screen.getByText('settings-open:redeem')).toBeTruthy();
    });

    test('tells the iframe when the quota is used up', () => {
        aiQuota.data = { totalCredits: '200', usedCredits: '200', remainingCredits: '0' };
        const { frame } = renderEmbed();
        const postMessage = vi.spyOn(frame.contentWindow!, 'postMessage');

        post(frame, { type: 'request-ai-quota' });
        expect(postMessage).toHaveBeenCalledWith(
            { source: 'firefly-web', type: 'ai-quota', limitReached: true, usedPercent: 100 },
            window.location.origin,
        );
    });

    test('force-refetches the AI quota once a turn stops streaming', () => {
        const { frame } = renderEmbed();
        const postMessage = vi.spyOn(frame.contentWindow!, 'postMessage');
        expect(refreshAiQuota).not.toHaveBeenCalled();

        post(frame, { type: 'streaming', sessionId: 's1', streaming: true });
        expect(refreshAiQuota).not.toHaveBeenCalled();

        post(frame, { type: 'streaming', sessionId: 's1', streaming: false });
        expect(refreshAiQuota).toHaveBeenCalledTimes(1);
        expect(refreshAiQuota).toHaveBeenCalledWith({ force: true });
        expect(postMessage).toHaveBeenCalledWith(
            { source: 'firefly-web', type: 'ai-quota-invalidate' },
            window.location.origin,
        );
    });

    test('refetches the AI quota only when the iframe asks for a refresh', () => {
        const { frame } = renderEmbed();
        expect(refreshAiQuota).not.toHaveBeenCalled();

        post(frame, { type: 'request-ai-quota' });
        expect(refreshAiQuota).not.toHaveBeenCalled();

        post(frame, { type: 'request-ai-quota', refresh: true });
        expect(refreshAiQuota).toHaveBeenCalledTimes(1);
        expect(refreshAiQuota).toHaveBeenCalledWith();

        post(frame, { type: 'request-ai-quota', refresh: 'force' });
        expect(refreshAiQuota).toHaveBeenCalledTimes(2);
        expect(refreshAiQuota).toHaveBeenLastCalledWith({ force: true });
    });
});
