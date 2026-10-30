/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { CHAT_PREFERENCES_STORAGE_KEY, readChatPreferences } from '@dimensiondev/utils/chatPreferences';

import { ChatSettingsModal } from '#/components/ChatSettingsModal.js';

const {
    quota,
    invalidateAiQuota,
    enqueueInfoMessage,
    enqueueSuccessMessage,
    enqueueMessageFromError,
    openAndWaitForCloseConfirmModal,
    archiveAllChatSessions,
    deleteAllChatSessions,
    invalidateChatSessions,
    invalidateQueries,
} = vi.hoisted(() => ({
    quota: { data: undefined as unknown, error: null as unknown, isLoading: false, refetch: vi.fn() },
    invalidateAiQuota: vi.fn(),
    enqueueInfoMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
    enqueueMessageFromError: vi.fn(),
    openAndWaitForCloseConfirmModal: vi.fn(),
    archiveAllChatSessions: vi.fn(),
    deleteAllChatSessions: vi.fn(),
    invalidateChatSessions: vi.fn(),
    invalidateQueries: vi.fn(),
}));

vi.mock('@lingui/core/macro', () => ({
    plural: (count: number, forms: { one: string; other: string }) =>
        (count === 1 ? forms.one : forms.other).split('#').join(String(count)),
}));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries }) }));
vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('@dimensiondev/ui/Modal', () => ({
    Modal: ({ open, children }: { open: boolean; children: ReactNode }) => (open ? children : null),
}));
vi.mock('#/components/ChatRedeemCodeSettings.js', () => ({
    ChatRedeemCodeSettings: ({ onBack }: { onBack: () => void }) =>
        createElement('button', { type: 'button', onClick: onBack }, 'redeem-back'),
}));
vi.mock('#/components/ChatMemorySettings.js', () => ({ ChatMemorySettings: () => 'memory-section' }));
vi.mock('#/components/ChatConnectionsSettings.js', () => ({
    ChatConnectionsSettings: () => 'connections-section',
}));
vi.mock('#/components/ChatSharedLinks.js', () => ({ ChatSharedLinks: () => 'shared-section' }));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueInfoMessage, enqueueSuccessMessage, enqueueMessageFromError }));
vi.mock('#/controllers/openConfirmModal.js', () => ({ openAndWaitForCloseConfirmModal }));
vi.mock('#/libs/ChatSessionsApi.js', () => ({ archiveAllChatSessions, deleteAllChatSessions }));
vi.mock('#/hooks/useChatSessions.js', () => ({ CHAT_SHARES_QUERY_KEY: ['chat-shares'], invalidateChatSessions }));
vi.mock('#/hooks/useChatAccess.js', () => ({ useAiQuota: () => quota, invalidateAiQuota }));
vi.mock('#/hooks/useChatMonthlyUsage.js', () => ({
    useChatMonthlyUsage: () => ({ data: undefined, error: null, isLoading: false, refetch: vi.fn() }),
}));
vi.mock('#/actions/changeCookies.js', () => ({ changeCookies: vi.fn() }));
vi.mock('#/hooks/useLocale.js', () => ({ useLocale: () => 'en' }));
vi.mock('#/components/MoreActionMenu.js', () => ({ MoreActionMenu: () => null }));
vi.mock('#/components/ChatArchivedSessions.js', () => ({
    ChatArchivedSessions: ({
        activeSessionId,
        onSelect,
        onDelete,
    }: {
        activeSessionId: string | null;
        onSelect: (id: string) => void;
        onDelete: (id: string) => void;
    }) =>
        createElement(
            'div',
            { 'data-testid': 'archived', 'data-active': activeSessionId },
            createElement('button', { type: 'button', onClick: () => onSelect('s1') }, 'open-s1'),
            createElement('button', { type: 'button', onClick: () => onDelete('s1') }, 'delete-s1'),
        ),
}));

function renderModal() {
    const onOpenSession = vi.fn();
    const onDeleteSession = vi.fn();
    const onArchiveAllSessions = vi.fn();
    const onDeleteAllSessions = vi.fn();
    render(
        createElement(ChatSettingsModal, {
            open: true,
            onClose: vi.fn(),
            activeSessionId: 'current',
            onOpenSession,
            onDeleteSession,
            onArchiveAllSessions,
            onDeleteAllSessions,
        }),
    );
    return { onOpenSession, onDeleteSession, onArchiveAllSessions, onDeleteAllSessions };
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    quota.data = undefined;
    localStorage.clear();
});

function openUsage() {
    fireEvent.click(screen.getByRole('button', { name: 'Usage' }));
}

describe('ChatSettingsModal', () => {
    test('opens on General and stores chat preferences on this device', () => {
        renderModal();
        expect(screen.getByRole('button', { name: 'General' }).getAttribute('aria-current')).toBe('page');

        const notifications = screen.getByRole('switch', { name: 'Reply notifications' });
        expect(notifications.getAttribute('aria-checked')).toBe('true');
        fireEvent.click(notifications);
        expect(readChatPreferences().replyNotifications).toBe(false);
        expect(screen.getByRole('switch', { name: 'Reply notifications' }).getAttribute('aria-checked')).toBe('false');

        fireEvent.click(screen.getByRole('switch', { name: 'Send with Enter' }));
        expect(screen.getByText('⌘/Ctrl+Enter sends, Enter adds a new line.')).toBeTruthy();

        // Outside production the model picker preference is present and off by default.
        const modelSelector = screen.getByRole('switch', { name: 'Model selector' });
        expect(modelSelector.getAttribute('aria-checked')).toBe('false');
        fireEvent.click(modelSelector);
        expect(readChatPreferences().showModelSelector).toBe(true);

        expect(JSON.parse(localStorage.getItem(CHAT_PREFERENCES_STORAGE_KEY) ?? '')).toMatchObject({
            enterToSend: false,
            replyNotifications: false,
            showModelSelector: true,
        });
    });

    test('refetches the quota when opened and shows the used share', () => {
        quota.data = { totalCredits: '200', usedCredits: '50', remainingCredits: '150' };
        renderModal();
        openUsage();

        expect(invalidateAiQuota).toHaveBeenCalled();
        expect(screen.getByText('25%')).toBeTruthy();
        expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('25');
        expect(screen.queryByText(/Usage limit reached/)).toBeNull();
    });

    test('explains the limit once the quota is used up', () => {
        quota.data = { totalCredits: '100', usedCredits: '120', remainingCredits: '-20' };
        renderModal();
        openUsage();

        expect(screen.getByText('100%')).toBeTruthy();
        expect(screen.getByText(/Usage limit reached/)).toBeTruthy();
    });

    test('opens the redeem code sub-page and goes back to usage', () => {
        renderModal();
        openUsage();
        expect(screen.queryByText('redeem-back')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Redeem' }));
        expect(screen.getByText('redeem-back')).toBeTruthy();
        expect(screen.queryByText('Token usage')).toBeNull();

        fireEvent.click(screen.getByText('redeem-back'));
        expect(screen.getByText('Token usage')).toBeTruthy();
    });

    test('switches between the usage, memory and connections sections', () => {
        renderModal();
        expect(screen.queryByText('memory-section')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Memory' }));
        expect(screen.getByText('memory-section')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Memory' }).getAttribute('aria-current')).toBe('page');

        fireEvent.click(screen.getByRole('button', { name: 'Connections' }));
        expect(screen.getByText('connections-section')).toBeTruthy();
        expect(screen.queryByText('memory-section')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Usage' }));
        expect(screen.getByRole('button', { name: 'Redeem' })).toBeTruthy();
    });

    test('opens archived chats from Privacy and forwards its actions', () => {
        const { onOpenSession, onDeleteSession } = renderModal();

        fireEvent.click(screen.getByRole('button', { name: 'Privacy' }));
        expect(screen.queryByTestId('archived')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Manage archived chats' }));
        expect(screen.getByTestId('archived').getAttribute('data-active')).toBe('current');
        expect(screen.queryByRole('button', { name: 'Redeem' })).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'open-s1' }));
        expect(onOpenSession).toHaveBeenCalledWith('s1');
        fireEvent.click(screen.getByRole('button', { name: 'delete-s1' }));
        expect(onDeleteSession).toHaveBeenCalledWith('s1');
    });

    test('opens shared chats from Privacy and goes back to the Privacy list', () => {
        renderModal();
        fireEvent.click(screen.getByRole('button', { name: 'Privacy' }));

        fireEvent.click(screen.getByRole('button', { name: 'Manage shared chats' }));
        expect(screen.getByText('shared-section')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.queryByText('shared-section')).toBeNull();
        expect(screen.getByRole('button', { name: 'Manage archived chats' })).toBeTruthy();
    });

    test('says exporting data is not ready yet', () => {
        renderModal();
        fireEvent.click(screen.getByRole('button', { name: 'Privacy' }));

        fireEvent.click(screen.getByRole('button', { name: 'Export data' }));
        expect(enqueueInfoMessage).toHaveBeenCalledWith(expect.stringMatching(/still in the works/));
    });

    test('archives every chat only after the user confirms', async () => {
        const { onArchiveAllSessions } = renderModal();
        fireEvent.click(screen.getByRole('button', { name: 'Privacy' }));

        openAndWaitForCloseConfirmModal.mockResolvedValueOnce(false);
        fireEvent.click(screen.getByRole('button', { name: 'Archive all' }));
        await waitFor(() => expect(openAndWaitForCloseConfirmModal).toHaveBeenCalledTimes(1));
        expect(archiveAllChatSessions).not.toHaveBeenCalled();

        openAndWaitForCloseConfirmModal.mockResolvedValueOnce(true);
        archiveAllChatSessions.mockResolvedValueOnce({ count: 3 });
        fireEvent.click(screen.getByRole('button', { name: 'Archive all' }));
        await waitFor(() => expect(onArchiveAllSessions).toHaveBeenCalled());
        expect(openAndWaitForCloseConfirmModal).toHaveBeenLastCalledWith(
            expect.objectContaining({ variant: 'normal', enableCancelButton: true }),
        );
        expect(enqueueSuccessMessage).toHaveBeenCalledWith('3 chats archived');
        expect(invalidateChatSessions).toHaveBeenCalled();
        expect(deleteAllChatSessions).not.toHaveBeenCalled();
    });

    test('deletes every chat after a danger confirmation and drops the cached share links', async () => {
        const { onDeleteAllSessions } = renderModal();
        fireEvent.click(screen.getByRole('button', { name: 'Privacy' }));

        openAndWaitForCloseConfirmModal.mockResolvedValueOnce(true);
        deleteAllChatSessions.mockResolvedValueOnce({ count: 1 });
        fireEvent.click(screen.getByRole('button', { name: 'Delete all' }));

        await waitFor(() => expect(onDeleteAllSessions).toHaveBeenCalled());
        expect(openAndWaitForCloseConfirmModal).toHaveBeenCalledWith(expect.objectContaining({ variant: 'danger' }));
        expect(enqueueSuccessMessage).toHaveBeenCalledWith('1 chat deleted');
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['chat-shares'] });
        expect(invalidateChatSessions).toHaveBeenCalled();
    });

    test('reports a failed delete and still refetches the lists', async () => {
        const { onDeleteAllSessions } = renderModal();
        fireEvent.click(screen.getByRole('button', { name: 'Privacy' }));

        const error = new Error('boom');
        openAndWaitForCloseConfirmModal.mockResolvedValueOnce(true);
        deleteAllChatSessions.mockRejectedValueOnce(error);
        fireEvent.click(screen.getByRole('button', { name: 'Delete all' }));

        await waitFor(() => expect(enqueueMessageFromError).toHaveBeenCalledWith(error, 'Failed to delete chats.'));
        expect(onDeleteAllSessions).not.toHaveBeenCalled();
        expect(invalidateChatSessions).toHaveBeenCalled();
    });
});
