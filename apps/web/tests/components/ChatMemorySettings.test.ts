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
vi.mock('@lingui/core/macro', () => ({
    plural: (count: number, forms: { one: string; other: string }) =>
        (count === 1 ? forms.one : forms.other).replace('#', String(count)),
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
    test('lists memories grouped by category and tag with the usage against the cap', () => {
        renderSettings({
            memories: [airport, chain, route, orphan],
            count: 4,
            limit: 100,
            categories: [...categories],
        });

        expect(screen.getByText('Profile')).toBeTruthy();
        expect(screen.getByText('Trading')).toBeTruthy();
        expect(screen.queryByText('Preferences')).toBeNull();
        expect(screen.getByText('travel')).toBeTruthy();
        expect(screen.getByText('2 memories')).toBeTruthy();
        expect(screen.getByText('chains')).toBeTruthy();
        expect(screen.getByText('1 memory')).toBeTruthy();
        expect(screen.getByText('nickname')).toBeTruthy();
        expect(screen.getByText('Ace')).toBeTruthy();
        expect(screen.queryByText('home_airport')).toBeNull();
        expect(screen.getByText('4 / 100')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Add memory' })).toBeNull();
    });

    test('opens a tag group and lists its memories', () => {
        renderSettings({
            memories: [airport, route],
            count: 2,
            limit: 100,
            categories: [...categories],
        });

        fireEvent.click(screen.getByRole('button', { name: /travel/ }));

        expect(screen.getByRole('heading', { name: 'travel' })).toBeTruthy();
        expect(screen.getByText('home_airport')).toBeTruthy();
        expect(screen.getByText('frequent_route')).toBeTruthy();
    });

    test('shows the empty state and the agent input', () => {
        renderSettings({ memories: [], count: 0, limit: 100, categories: [...categories] });
        expect(screen.getByText(/hasn't remembered anything/)).toBeTruthy();
        expect(screen.getByPlaceholderText('Tell Firefly what to remember')).toBeTruthy();
    });

    test('opens the detail page from an untagged row and shows category metadata', () => {
        renderSettings({
            memories: [orphan],
            count: 1,
            limit: 100,
            categories: [...categories],
        });

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

        expect(screen.getByRole('heading', { name: 'nickname' })).toBeTruthy();
        expect(screen.getByText('Ace')).toBeTruthy();
        expect(screen.getByText(/Profile/)).toBeTruthy();
        expect(screen.queryByLabelText('Value')).toBeNull();
        expect(screen.getByPlaceholderText('Tell Firefly what to change')).toBeTruthy();
    });

    test('opens a memory from a tag group and returns to the tag on back', () => {
        renderSettings({
            memories: [airport, route],
            count: 2,
            limit: 100,
            categories: [...categories],
        });

        fireEvent.click(screen.getByRole('button', { name: /travel/ }));
        fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);

        expect(screen.getByRole('heading', { name: 'home_airport' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.getByRole('heading', { name: 'travel' })).toBeTruthy();
    });

    test('sends an instruct turn from the list and refreshes memories', async () => {
        instruct.instructChatMemory.mockResolvedValue(undefined);
        renderSettings({ memories: [], count: 0, limit: 100, categories: [...categories] });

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
        renderSettings({
            memories: [orphan],
            count: 1,
            limit: 100,
            categories: [...categories],
        });

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        const input = screen.getByPlaceholderText('Tell Firefly what to change');
        fireEvent.change(input, { target: { value: 'Use Ace instead' } });
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send' })));

        await waitFor(() => {
            expect(instruct.instructChatMemory).toHaveBeenCalledWith('Use Ace instead', {
                key: 'nickname',
                signal: expect.any(AbortSignal),
            });
        });
        expect(memories.refetch).toHaveBeenCalled();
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

    test('deletes a memory from the untagged list', async () => {
        api.deleteChatMemory.mockResolvedValue({ key: 'nickname', deleted: true });
        renderSettings({
            memories: [orphan],
            count: 1,
            limit: 100,
            categories: [...categories],
        });

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Delete' })));

        expect(api.deleteChatMemory).toHaveBeenCalledWith('nickname');
        expect(invalidateChatMemories).toHaveBeenCalled();
    });

    test('deletes from the detail page and returns to the list', async () => {
        api.deleteChatMemory.mockResolvedValue({ key: 'nickname', deleted: true });
        renderSettings({
            memories: [orphan],
            count: 1,
            limit: 100,
            categories: [...categories],
        });

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Delete' })));

        expect(api.deleteChatMemory).toHaveBeenCalledWith('nickname');
        expect(screen.getByPlaceholderText('Tell Firefly what to remember')).toBeTruthy();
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
