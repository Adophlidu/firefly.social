/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatSettingsModal } from '#/components/ChatSettingsModal.js';

const { quota, invalidateAiQuota } = vi.hoisted(() => ({
    quota: { data: undefined as unknown, error: null as unknown, isLoading: false, refetch: vi.fn() },
    invalidateAiQuota: vi.fn(),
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
vi.mock('#/components/ChatTelegramSettings.js', () => ({ ChatTelegramSettings: () => 'telegram-section' }));
vi.mock('#/hooks/useChatAccess.js', () => ({ useAiQuota: () => quota, invalidateAiQuota }));
vi.mock('#/components/ChatCredentialsPanel.js', () => ({ ChatCredentialsPanel: () => 'credentials-panel' }));

function renderModal() {
    render(createElement(ChatSettingsModal, { open: true, onClose: vi.fn() }));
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

    test('lists the API keys in the right pane instead of another modal', () => {
        renderModal();
        expect(screen.queryByText('credentials-panel')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: /API keys/ }));
        expect(screen.getByText('credentials-panel')).toBeTruthy();
        expect(screen.queryByText('Invite code')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Usage' }));
        expect(screen.queryByText('credentials-panel')).toBeNull();
    });

    test('switches between the usage, memory and Telegram sections', () => {
        renderModal();
        expect(screen.queryByText('memory-section')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Memory' }));
        expect(screen.getByText('memory-section')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Memory' }).getAttribute('aria-current')).toBe('page');

        fireEvent.click(screen.getByRole('button', { name: 'Telegram' }));
        expect(screen.getByText('telegram-section')).toBeTruthy();
        expect(screen.queryByText('memory-section')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Usage' }));
        expect(screen.getByRole('button', { name: 'Redeem' })).toBeTruthy();
    });
});
