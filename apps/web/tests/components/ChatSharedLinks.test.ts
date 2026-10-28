/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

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

        fireEvent.click(screen.getAllByRole('button', { name: 'Copy link' })[0]!);
        expect(copy).toHaveBeenCalledWith(expect.stringMatching(/\/chat\/share\/abc$/));
    });

    test('revokes a link optimistically', async () => {
        listChatShares.mockResolvedValue({ shares: [share('abc', 'BTC price'), share('def', 'Other')] });
        revokeChatShare.mockResolvedValue({});
        const { client } = renderLinks();

        await screen.findByText('BTC price');
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete link' })[0]!);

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
