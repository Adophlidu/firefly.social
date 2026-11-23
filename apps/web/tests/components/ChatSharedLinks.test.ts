/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';
import { createQueryClientWrapper, createTestQueryClient } from '@tests/fixtures/queryClient.js';

import { ChatSharedLinks } from '#/components/ChatSharedLinks.js';
import { CHAT_SHARES_QUERY_KEY } from '#/hooks/useChatSessions.js';
import type { ChatShareRow } from '#/libs/ChatSessionsApi.js';

const { listChatShares, revokeChatShare, copy } = vi.hoisted(() => ({
    listChatShares: vi.fn(),
    revokeChatShare: vi.fn(),
    copy: vi.fn(),
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({
        t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values),
        i18n: { locale: 'en' },
    }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => 'loading' }));
vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('#/hooks/useCopyText.js', () => ({ useCopyText: () => [false, copy] }));
vi.mock('#/libs/ChatSessionsApi.js', () => ({ listChatShares, revokeChatShare }));

function share(shareId: string, title: string | null): ChatShareRow {
    return { shareId, sessionId: `s-${shareId}`, title, createdAt: '2026-10-01T00:00:00.000Z' };
}

function renderLinks() {
    const client = createTestQueryClient();
    render(createElement(ChatSharedLinks, { enabled: true }), { wrapper: createQueryClientWrapper(client) });
    return { client };
}

/** Opens the row's more menu so Copy / Delete are in the document. */
async function openShareActions(index = 0) {
    fireEvent.click(screen.getAllByRole('button', { name: 'More' })[index]!);
}

beforeEach(() => {
    // Headless UI menu close() uses ResizeObserver; jsdom does not provide it.
    globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    } as unknown as typeof ResizeObserver;
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ChatSharedLinks', () => {
    test('lists live links and copies the public URL', async () => {
        listChatShares.mockResolvedValue({ shares: [share('abc', 'BTC price'), share('def', null)] });
        renderLinks();

        expect(await screen.findByText('BTC price')).toBeTruthy();
        expect(screen.getByText('New conversation')).toBeTruthy();

        await openShareActions(0);
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Copy link', hidden: true }));
        expect(copy).toHaveBeenCalledWith(expect.stringMatching(/\/chat\/share\/abc$/));
    });

    test('revokes a link optimistically', async () => {
        listChatShares.mockResolvedValue({ shares: [share('abc', 'BTC price'), share('def', 'Other')] });
        revokeChatShare.mockResolvedValue({});
        const { client } = renderLinks();

        await screen.findByText('BTC price');
        await openShareActions(0);
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete link', hidden: true }));

        expect(revokeChatShare).toHaveBeenCalledWith('abc');
        await waitFor(() => expect(screen.queryByText('BTC price')).toBeNull());
        expect(client.getQueryData<ChatShareRow[]>(CHAT_SHARES_QUERY_KEY)?.map((s) => s.shareId)).toEqual(['def']);
    });

    test('shows the empty state', async () => {
        listChatShares.mockResolvedValue({ shares: [] });
        renderLinks();

        expect(await screen.findByText('No shared chats.')).toBeTruthy();
    });

    test('retries after a failed load', async () => {
        listChatShares.mockRejectedValueOnce(new Error('boom')).mockResolvedValue({ shares: [] });
        renderLinks();

        fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
        expect(await screen.findByText('No shared chats.')).toBeTruthy();
    });
});
