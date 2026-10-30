/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatMemorySettings } from '#/components/ChatMemorySettings.js';

const { memories, api, instruct, invalidateChatMemories, invalidateAiQuota } = vi.hoisted(() => ({
    memories: { data: undefined as unknown, error: null as unknown, isLoading: false, refetch: vi.fn() },
    api: { deleteChatMemory: vi.fn() },
    instruct: { instructChatMemory: vi.fn() },
    invalidateChatMemories: vi.fn(),
    invalidateAiQuota: vi.fn(),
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
vi.mock('#/providers/firefly/agent/ChatMemoriesApi.js', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    ...api,
}));
vi.mock('#/providers/firefly/agent/ChatMemoryInstructApi.js', () => instruct);

const chain = { key: 'main_chain', value: 'Base', updatedAt: '2026-10-12T00:00:00.000Z' };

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
    test('lists memories with the usage against the cap', () => {
        renderSettings({ memories: [chain], count: 1, limit: 100 });

        expect(screen.getByText('main_chain')).toBeTruthy();
        expect(screen.getByText('Base')).toBeTruthy();
        expect(screen.getByText('1 / 100')).toBeTruthy();
        expect(screen.getByText('yesterday')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Add memory' })).toBeNull();
    });

    test('shows the empty state and the agent input', () => {
        renderSettings({ memories: [], count: 0, limit: 100 });
        expect(screen.getByText(/hasn't remembered anything/)).toBeTruthy();
        expect(screen.getByPlaceholderText('Tell Firefly what to remember')).toBeTruthy();
    });

    test('opens the detail page from Edit and shows a read-only value', () => {
        renderSettings({ memories: [chain], count: 1, limit: 100 });

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

        expect(screen.getByRole('heading', { name: 'main_chain' })).toBeTruthy();
        expect(screen.getByText('Base')).toBeTruthy();
        expect(screen.queryByLabelText('Value')).toBeNull();
        expect(screen.getByPlaceholderText('Tell Firefly what to change')).toBeTruthy();
    });

    test('sends an instruct turn from the list and refreshes memories', async () => {
        instruct.instructChatMemory.mockResolvedValue(undefined);
        renderSettings({ memories: [], count: 0, limit: 100 });

        const input = screen.getByPlaceholderText('Tell Firefly what to remember');
        fireEvent.change(input, { target: { value: ' I prefer Base ' } });
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send' })));

        await waitFor(() => {
            expect(instruct.instructChatMemory).toHaveBeenCalledWith('I prefer Base', {
                key: undefined,
                signal: expect.any(AbortSignal),
            });
        });
        expect(memories.refetch).toHaveBeenCalled();
        expect(invalidateAiQuota).toHaveBeenCalled();
        expect((input as HTMLTextAreaElement).value).toBe('');
    });

    test('sends an instruct turn scoped to the open key from the detail page', async () => {
        instruct.instructChatMemory.mockResolvedValue(undefined);
        renderSettings({ memories: [chain], count: 1, limit: 100 });

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        const input = screen.getByPlaceholderText('Tell Firefly what to change');
        fireEvent.change(input, { target: { value: 'Use Arbitrum instead' } });
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send' })));

        await waitFor(() => {
            expect(instruct.instructChatMemory).toHaveBeenCalledWith('Use Arbitrum instead', {
                key: 'main_chain',
                signal: expect.any(AbortSignal),
            });
        });
        expect(memories.refetch).toHaveBeenCalled();
    });

    test('surfaces an instruct error without clearing the draft', async () => {
        instruct.instructChatMemory.mockRejectedValue(new Error('usage limit reached'));
        renderSettings({ memories: [], count: 0, limit: 100 });

        const input = screen.getByPlaceholderText('Tell Firefly what to remember');
        fireEvent.change(input, { target: { value: 'Remember Base' } });
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send' })));

        await waitFor(() => expect(screen.getByText('usage limit reached')).toBeTruthy());
        expect((input as HTMLTextAreaElement).value).toBe('Remember Base');
        expect(memories.refetch).not.toHaveBeenCalled();
    });

    test('deletes a memory from the list', async () => {
        api.deleteChatMemory.mockResolvedValue({ key: 'main_chain', deleted: true });
        renderSettings({ memories: [chain], count: 1, limit: 100 });

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Delete' })));

        expect(api.deleteChatMemory).toHaveBeenCalledWith('main_chain');
        expect(invalidateChatMemories).toHaveBeenCalled();
    });

    test('deletes from the detail page and returns to the list', async () => {
        api.deleteChatMemory.mockResolvedValue({ key: 'main_chain', deleted: true });
        renderSettings({ memories: [chain], count: 1, limit: 100 });

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Delete' })));

        expect(api.deleteChatMemory).toHaveBeenCalledWith('main_chain');
        expect(screen.getByPlaceholderText('Tell Firefly what to remember')).toBeTruthy();
    });

    test('shows the full-cap tip without blocking the agent input', () => {
        renderSettings({ memories: [chain], count: 100, limit: 100 });

        expect(screen.getByText(/Memory is full/)).toBeTruthy();
        expect((screen.getByPlaceholderText('Tell Firefly what to remember') as HTMLTextAreaElement).disabled).toBe(
            false,
        );
    });
});
