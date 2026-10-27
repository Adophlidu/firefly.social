/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatSettingsModal } from '#/components/ChatSettingsModal.js';

const { quota, redeemCode, toasts, invalidateAiQuota } = vi.hoisted(() => ({
    quota: { data: undefined as unknown, error: null as unknown, isLoading: false, refetch: vi.fn() },
    redeemCode: vi.fn(),
    toasts: { enqueueInfoMessage: vi.fn(), enqueueSuccessMessage: vi.fn() },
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
vi.mock('#/helpers/enqueueMessage.js', () => toasts);
vi.mock('#/hooks/useChatAccess.js', () => ({ useAiQuota: () => quota, invalidateAiQuota }));
vi.mock('#/hooks/useRedeemAiCode.js', () => ({ useRedeemAiCode: () => [{ loading: false }, redeemCode] }));

function renderModal(onOpenCredentials = vi.fn()) {
    render(createElement(ChatSettingsModal, { open: true, onClose: vi.fn(), onOpenCredentials }));
    return onOpenCredentials;
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    quota.data = undefined;
});

describe('ChatSettingsModal', () => {
    test('refetches the quota when opened and shows the usage', () => {
        quota.data = { totalCredits: '200', usedCredits: '50', remainingCredits: '150' };
        renderModal();

        expect(invalidateAiQuota).toHaveBeenCalled();
        expect(screen.getByText('50 / 200')).toBeTruthy();
        expect(screen.getByText('150 remaining')).toBeTruthy();
        expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('25');
    });

    test('shows the debt when the quota is overdrawn', () => {
        quota.data = { totalCredits: '100', usedCredits: '120', remainingCredits: '-20' };
        renderModal();

        expect(screen.getByText('Over quota by 20')).toBeTruthy();
        expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
    });

    test('redeems a code and tells a repeat redemption apart', async () => {
        redeemCode.mockResolvedValueOnce({ alreadyRedeemed: false }).mockResolvedValueOnce({ alreadyRedeemed: true });
        renderModal();
        const input = screen.getByLabelText('Invite code') as HTMLInputElement;

        fireEvent.change(input, { target: { value: 'a1b2c3' } });
        await act(async () => fireEvent.submit(input.form!));
        expect(redeemCode).toHaveBeenCalledWith('A1B2C3');
        expect(toasts.enqueueSuccessMessage).toHaveBeenCalledWith('Invite code redeemed.');
        expect(input.value).toBe('');

        fireEvent.change(input, { target: { value: 'a1b2c3' } });
        await act(async () => fireEvent.submit(input.form!));
        expect(toasts.enqueueInfoMessage).toHaveBeenCalledWith('You have already redeemed this invite code.');
    });

    test('opens the API key manager', () => {
        const onOpenCredentials = renderModal();
        fireEvent.click(screen.getByRole('button', { name: /Manage connected API keys/ }));
        expect(onOpenCredentials).toHaveBeenCalled();
    });
});
