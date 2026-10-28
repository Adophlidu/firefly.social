/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatSettingsModal } from '#/components/ChatSettingsModal.js';

const { quota, invalidateAiQuota, enqueueInfoMessage } = vi.hoisted(() => ({
    quota: { data: undefined as unknown, error: null as unknown, isLoading: false, refetch: vi.fn() },
    invalidateAiQuota: vi.fn(),
    enqueueInfoMessage: vi.fn(),
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('@dimensiondev/ui/Modal', () => ({
    Modal: ({ open, children }: { open: boolean; children: ReactNode }) => (open ? children : null),
}));
vi.mock('#/components/ChatRedeemCodeModal.js', () => ({
    ChatRedeemCodeModal: ({ open }: { open: boolean }) => (open ? 'redeem-open' : null),
}));
vi.mock('#/components/ChatMemorySettings.js', () => ({ ChatMemorySettings: () => 'memory-section' }));
vi.mock('#/components/ChatConnectionsSettings.js', () => ({
    ChatConnectionsSettings: () => 'connections-section',
}));
vi.mock('#/components/ChatSharedLinks.js', () => ({ ChatSharedLinks: () => 'shared-section' }));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueInfoMessage }));
vi.mock('#/hooks/useChatAccess.js', () => ({ useAiQuota: () => quota, invalidateAiQuota }));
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
    render(
        createElement(ChatSettingsModal, {
            open: true,
            onClose: vi.fn(),
            activeSessionId: 'current',
            onOpenSession,
            onDeleteSession,
        }),
    );
    return { onOpenSession, onDeleteSession };
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    quota.data = undefined;
});

describe('ChatSettingsModal', () => {
    test('refetches the quota when opened and shows the remaining share', () => {
        quota.data = { totalCredits: '200', usedCredits: '50', remainingCredits: '150' };
        renderModal();

        expect(invalidateAiQuota).toHaveBeenCalled();
        expect(screen.getByText('75%')).toBeTruthy();
        expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('75');
        expect(screen.queryByText(/Usage limit reached/)).toBeNull();
    });

    test('explains the limit once the quota is used up', () => {
        quota.data = { totalCredits: '100', usedCredits: '120', remainingCredits: '-20' };
        renderModal();

        expect(screen.getByText('0%')).toBeTruthy();
        expect(screen.getByText(/Usage limit reached/)).toBeTruthy();
    });

    test('opens the redeem code modal', () => {
        renderModal();
        expect(screen.queryByText('redeem-open')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Redeem' }));
        expect(screen.getByText('redeem-open')).toBeTruthy();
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
});
