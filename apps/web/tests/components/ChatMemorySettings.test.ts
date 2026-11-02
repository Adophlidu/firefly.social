/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatMemorySettings } from '#/components/ChatMemorySettings.js';

const { memories, api, instruct, invalidateChatMemories, invalidateAiQuota, confirm } = vi.hoisted(() => ({
    memories: { data: undefined as unknown, error: null as unknown, isLoading: false, refetch: vi.fn() },
    api: { deleteChatMemory: vi.fn() },
    instruct: { instructChatMemory: vi.fn() },
    invalidateChatMemories: vi.fn(),
    invalidateAiQuota: vi.fn(),
    confirm: { openAndWaitForCloseConfirmModal: vi.fn() },
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('@dimensiondev/utils/formatRelativeTime', () => ({
    formatRelativeTime: () => 'yesterday',
}));
vi.mock('#/hooks/useChatMemories.js', () => ({ useChatMemories: () => memories, invalidateChatMemories }));
vi.mock('#/hooks/useChatAccess.js', () => ({ invalidateAiQuota }));
vi.mock('#/helpers/exportChatMemories.js', () => ({ downloadChatMemoriesZip: vi.fn() }));
vi.mock('#/providers/firefly/agent/ChatMemoriesApi.js', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    ...api,
}));
vi.mock('#/providers/firefly/agent/ChatMemoryInstructApi.js', () => instruct);
vi.mock('#/controllers/openConfirmModal.js', () => confirm);

const categories = ['profile', 'preferences', 'trading', 'interests', 'other'] as const;

const chain = {
    key: 'main_chain',
    value: 'Base',
    category: 'trading' as const,
    tag: 'chains',
    updatedAt: '2026-10-12T00:00:00.000Z',
};

const airport = {
    key: 'home_airport',
    value: 'PVG',
    category: 'profile' as const,
    tag: 'travel',
    updatedAt: '2026-10-13T00:00:00.000Z',
};

const route = {
    key: 'frequent_route',
    value: 'PVG-NRT',
    category: 'profile' as const,
    tag: 'travel',
    updatedAt: '2026-10-11T00:00:00.000Z',
};

const orphan = {
    key: 'nickname',
    value: 'Ace',
    category: 'profile' as const,
    tag: null,
    updatedAt: '2026-10-10T00:00:00.000Z',
};

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    memories.data = undefined;
    memories.isLoading = false;
    memories.error = null;
});

function renderSettings(data: unknown) {
    memories.data = data;
    render(createElement(ChatMemorySettings));
}

describe('ChatMemorySettings', () => {
    test('lists categories and tag rows on one page without drill-in', () => {
        renderSettings({
            memories: [airport, chain, route, orphan],
            count: 4,
            limit: 100,
            categories: [...categories],
        });

        expect(screen.getByText('Profile')).toBeTruthy();
        expect(screen.getByText('Trading')).toBeTruthy();
        expect(screen.queryByText('Preferences')).toBeNull();
        expect(screen.getByText('Travel')).toBeTruthy();
        expect(screen.getByText('PVG · PVG-NRT')).toBeTruthy();
        expect(screen.getByText('Chains')).toBeTruthy();
        expect(screen.getByText('Base')).toBeTruthy();
        expect(screen.getByText('nickname')).toBeTruthy();
        expect(screen.getByText('Ace')).toBeTruthy();
        expect(screen.queryByText('home_airport')).toBeNull();
        expect(screen.getAllByText(/Updated yesterday/).length).toBeGreaterThan(0);
        expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
        expect(screen.getByText('4 / 100')).toBeTruthy();
    });

    test('shows the empty state and the agent input', () => {
        renderSettings({ memories: [], count: 0, limit: 100, categories: [...categories] });
        expect(screen.getByText(/hasn't remembered anything/)).toBeTruthy();
        expect(screen.getByPlaceholderText('Tell Firefly what to remember')).toBeTruthy();
        expect((screen.getByRole('button', { name: 'Export memory' }) as HTMLButtonElement).disabled).toBe(true);
    });

    test('exports memories from the row above the list', async () => {
        const { downloadChatMemoriesZip } = await import('#/helpers/exportChatMemories.js');
        renderSettings({
            memories: [airport, orphan],
            count: 2,
            limit: 100,
            categories: [...categories],
        });

        const button = screen.getByRole('button', { name: 'Export memory' }) as HTMLButtonElement;
        expect(button.disabled).toBe(false);
        fireEvent.click(button);
        expect(downloadChatMemoriesZip).toHaveBeenCalledWith([airport, orphan]);
    });

    test('sends an instruct turn from the list and refreshes memories', async () => {
        instruct.instructChatMemory.mockResolvedValue(undefined);
        renderSettings({ memories: [], count: 0, limit: 100, categories: [...categories] });

        const input = screen.getByPlaceholderText('Tell Firefly what to remember');
        fireEvent.change(input, { target: { value: ' I prefer Base ' } });
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send' })));

        await waitFor(() => {
            expect(instruct.instructChatMemory).toHaveBeenCalledWith('I prefer Base', {
                signal: expect.any(AbortSignal),
            });
        });
        expect(memories.refetch).toHaveBeenCalled();
        expect(invalidateAiQuota).toHaveBeenCalled();
        expect((input as HTMLTextAreaElement).value).toBe('');
    });

    test('surfaces an instruct error without clearing the draft', async () => {
        instruct.instructChatMemory.mockRejectedValue(new Error('usage limit reached'));
        renderSettings({ memories: [], count: 0, limit: 100, categories: [...categories] });

        const input = screen.getByPlaceholderText('Tell Firefly what to remember');
        fireEvent.change(input, { target: { value: 'Remember Base' } });
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send' })));

        await waitFor(() => expect(screen.getByText('usage limit reached')).toBeTruthy());
        expect((input as HTMLTextAreaElement).value).toBe('Remember Base');
        expect(memories.refetch).not.toHaveBeenCalled();
    });

    test('deletes an untagged memory from the list', async () => {
        confirm.openAndWaitForCloseConfirmModal.mockResolvedValue(true);
        api.deleteChatMemory.mockResolvedValue({ key: 'nickname', deleted: true });
        renderSettings({
            memories: [orphan],
            count: 1,
            limit: 100,
            categories: [...categories],
        });

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Delete' })));

        expect(confirm.openAndWaitForCloseConfirmModal).toHaveBeenCalledTimes(1);
        expect(api.deleteChatMemory).toHaveBeenCalledWith('nickname');
        expect(invalidateChatMemories).toHaveBeenCalled();
    });

    test('deletes every memory in a tag group', async () => {
        confirm.openAndWaitForCloseConfirmModal.mockResolvedValue(true);
        api.deleteChatMemory.mockResolvedValue({ key: 'x', deleted: true });
        renderSettings({
            memories: [airport, route],
            count: 2,
            limit: 100,
            categories: [...categories],
        });

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Delete' })));

        expect(api.deleteChatMemory).toHaveBeenCalledWith('home_airport');
        expect(api.deleteChatMemory).toHaveBeenCalledWith('frequent_route');
        expect(invalidateChatMemories).toHaveBeenCalled();
    });

    test('keeps the memory when the delete confirmation is dismissed', async () => {
        confirm.openAndWaitForCloseConfirmModal.mockResolvedValue(false);
        renderSettings({
            memories: [orphan],
            count: 1,
            limit: 100,
            categories: [...categories],
        });

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Delete' })));

        expect(confirm.openAndWaitForCloseConfirmModal).toHaveBeenCalledTimes(1);
        expect(api.deleteChatMemory).not.toHaveBeenCalled();
        expect(invalidateChatMemories).not.toHaveBeenCalled();
    });

    test('shows the full-cap tip without blocking the agent input', () => {
        renderSettings({
            memories: [orphan],
            count: 100,
            limit: 100,
            categories: [...categories],
        });

        expect(screen.getByText(/Memory is full/)).toBeTruthy();
        expect((screen.getByPlaceholderText('Tell Firefly what to remember') as HTMLTextAreaElement).disabled).toBe(
            false,
        );
    });
});
