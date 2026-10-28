/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatMemorySettings } from '#/components/ChatMemorySettings.js';

const { memories, api, invalidateChatMemories } = vi.hoisted(() => ({
    memories: { data: undefined as unknown, error: null as unknown, isLoading: false, refetch: vi.fn() },
    api: { putChatMemory: vi.fn(), deleteChatMemory: vi.fn() },
    invalidateChatMemories: vi.fn(),
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/hooks/useChatMemories.js', () => ({ useChatMemories: () => memories, invalidateChatMemories }));
vi.mock('#/providers/firefly/agent/ChatMemoriesApi.js', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    ...api,
}));

const chain = { key: 'main_chain', value: 'Base', updatedAt: '2026-10-12T00:00:00.000Z' };

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    memories.data = undefined;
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
    });

    test('shows the empty state', () => {
        renderSettings({ memories: [], count: 0, limit: 100 });
        expect(screen.getByText(/hasn't remembered anything/)).toBeTruthy();
    });

    test('edits a value under the same key', async () => {
        api.putChatMemory.mockResolvedValue({ memory: { ...chain, value: 'Arbitrum' } });
        renderSettings({ memories: [chain], count: 1, limit: 100 });

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        const value = screen.getByLabelText('Value') as HTMLTextAreaElement;
        fireEvent.change(value, { target: { value: ' Arbitrum ' } });
        await act(async () => fireEvent.submit(value.form!));

        expect(api.putChatMemory).toHaveBeenCalledWith('main_chain', 'Arbitrum');
        expect(invalidateChatMemories).toHaveBeenCalled();
        expect(screen.queryByLabelText('Value')).toBeNull();
    });

    test('adds a memory and rejects a malformed key', async () => {
        api.putChatMemory.mockResolvedValue({ memory: chain });
        renderSettings({ memories: [], count: 0, limit: 100 });

        fireEvent.click(screen.getByRole('button', { name: 'Add memory' }));
        const key = screen.getByPlaceholderText('main_chain');
        fireEvent.change(key, { target: { value: 'main chain' } });
        fireEvent.change(screen.getByLabelText('Value'), { target: { value: 'Base' } });
        expect(screen.getByText(/Use lowercase letters/)).toBeTruthy();
        expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true);

        fireEvent.change(key, { target: { value: 'Main_Chain' } });
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Save' })));

        expect(api.putChatMemory).toHaveBeenCalledWith('main_chain', 'Base');
    });

    test('shows the server error when saving fails', async () => {
        api.putChatMemory.mockRejectedValue(new Error('memory limit reached'));
        renderSettings({ memories: [chain], count: 1, limit: 100 });

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        const value = screen.getByLabelText('Value');
        fireEvent.change(value, { target: { value: 'Arbitrum' } });
        await act(async () => fireEvent.submit((value as HTMLTextAreaElement).form!));

        expect(screen.getByText('memory limit reached')).toBeTruthy();
        expect(invalidateChatMemories).not.toHaveBeenCalled();
    });

    test('deletes a memory', async () => {
        api.deleteChatMemory.mockResolvedValue({ key: 'main_chain', deleted: true });
        renderSettings({ memories: [chain], count: 1, limit: 100 });

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Delete' })));

        expect(api.deleteChatMemory).toHaveBeenCalledWith('main_chain');
        expect(invalidateChatMemories).toHaveBeenCalled();
    });

    test('blocks adding once the cap is reached', () => {
        renderSettings({ memories: [chain], count: 100, limit: 100 });

        expect((screen.getByRole('button', { name: 'Add memory' }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByText(/Memory is full/)).toBeTruthy();
    });
});
