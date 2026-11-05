/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatInviteCodeModal } from '#/components/ChatInviteCodeModal.js';
import { FetchError } from '#/constants/error.js';

const { api, toasts, invalidateAiQuota, invalidateAiRedemptions } = vi.hoisted(() => ({
    api: { redeemAiCode: vi.fn(), getAiWhitelistStatus: vi.fn(), joinAiWhitelist: vi.fn() },
    toasts: { enqueueErrorMessage: vi.fn(), enqueueSuccessMessage: vi.fn(), enqueueWarningMessage: vi.fn() },
    invalidateAiQuota: vi.fn(),
    invalidateAiRedemptions: vi.fn(),
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/providers/firefly/agent/AiQuotaApi.js', () => api);
vi.mock('#/helpers/enqueueMessage.js', () => toasts);
vi.mock('#/hooks/useChatAccess.js', () => ({ invalidateAiQuota, invalidateAiRedemptions }));

const REDEEMED = { credits: 100, expiresAt: '', redeemedAt: '', alreadyRedeemed: false };

function fetchError(status: number, code: number) {
    return new FetchError('failed', '/v1/ai/redeem-code', status, '', JSON.stringify({ code, error: ['x'] }));
}

function renderModal() {
    render(createElement(ChatInviteCodeModal));
    return {
        input: screen.getByLabelText('Invite code') as HTMLInputElement,
        submit: screen.getByRole('button', { name: /Unlock Access|Verifying/ }) as HTMLButtonElement,
    };
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ChatInviteCodeModal', () => {
    test('enables Unlock Access only for six letters or digits', () => {
        const { input, submit } = renderModal();
        expect(submit.disabled).toBe(true);

        fireEvent.change(input, { target: { value: 'a1b2c' } });
        expect(submit.disabled).toBe(true);

        fireEvent.change(input, { target: { value: 'a1b2c3' } });
        expect(input.value).toBe('a1b2c3');
        expect(submit.disabled).toBe(false);

        fireEvent.change(input, { target: { value: 'a1B2c3' } });
        expect(input.value).toBe('a1B2c3');
        expect(submit.disabled).toBe(false);
    });

    test('submits the typed code as-is once, then refetches the quota', async () => {
        let resolve!: (value: typeof REDEEMED) => void;
        api.redeemAiCode.mockReturnValue(new Promise((r) => (resolve = r)));
        const { input } = renderModal();

        fireEvent.change(input, { target: { value: 'a1B2c3' } });
        await act(async () => fireEvent.submit(input.form!));
        await act(async () => fireEvent.submit(input.form!));

        expect(api.redeemAiCode).toHaveBeenCalledTimes(1);
        expect(api.redeemAiCode).toHaveBeenCalledWith('a1B2c3');
        expect(screen.getByText('Verifying...')).toBeTruthy();

        await act(async () => resolve(REDEEMED));
        expect(invalidateAiQuota).toHaveBeenCalled();
        expect(toasts.enqueueSuccessMessage).toHaveBeenCalledWith('🎉 Access unlocked!');
    });

    test.each([
        [400, 2710, 'Invalid or expired invite code. Please try again.', true],
        [400, 2717, 'Invalid or expired invite code. Please try again.', true],
        [429, 2712, 'Too many attempts. Please wait a minute and try again.', false],
        [408, 2711, 'The request timed out. Please try again with the same code.', false],
        [500, 1000, 'Failed to verify the invite code.', false],
    ])('maps HTTP %i / code %i to its message', async (status, code, message, clearInput) => {
        api.redeemAiCode.mockRejectedValue(fetchError(status, code));
        const { input } = renderModal();

        fireEvent.change(input, { target: { value: 'A1B2C3' } });
        await act(async () => fireEvent.submit(input.form!));

        expect(toasts.enqueueErrorMessage).toHaveBeenCalledWith(message, expect.anything());
        expect(invalidateAiQuota).not.toHaveBeenCalled();
        expect(input.value).toBe(clearInput ? '' : 'A1B2C3');
    });

    test('pastes the normalized clipboard text', async () => {
        Object.assign(navigator, { clipboard: { readText: vi.fn().mockResolvedValue('  a1b2c3 \n') } });
        const { input } = renderModal();

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'PASTE' })));

        expect(input.value).toBe('a1b2c3');
    });

    test('ignores a denied clipboard', async () => {
        Object.assign(navigator, { clipboard: { readText: vi.fn().mockRejectedValue(new Error('denied')) } });
        const { input } = renderModal();

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'PASTE' })));

        expect(input.value).toBe('');
    });

    test('joins the waitlist only when the account has not applied yet', async () => {
        api.getAiWhitelistStatus.mockResolvedValueOnce({ status: null }).mockResolvedValueOnce({ status: 'pending' });
        api.joinAiWhitelist.mockResolvedValue({ status: 'pending' });
        renderModal();
        const link = screen.getByRole('button', { name: /Join the waitlist/ });

        await act(async () => fireEvent.click(link));
        expect(api.joinAiWhitelist).toHaveBeenCalledTimes(1);
        expect(toasts.enqueueSuccessMessage).toHaveBeenCalledWith("You're on the waitlist!");

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Join the waitlist' })));
        expect(api.joinAiWhitelist).toHaveBeenCalledTimes(1);
        expect(toasts.enqueueWarningMessage).toHaveBeenCalledWith('You are on the waitlist.');
        expect(screen.getByLabelText('Invite code')).toBeTruthy();
    });

    test('refetches the quota for an approved application', async () => {
        api.getAiWhitelistStatus.mockResolvedValue({ status: 'approved' });
        renderModal();

        await act(async () => fireEvent.click(screen.getByRole('button', { name: /Join the waitlist/ })));

        expect(api.joinAiWhitelist).not.toHaveBeenCalled();
        expect(invalidateAiQuota).toHaveBeenCalled();
        expect(toasts.enqueueSuccessMessage).toHaveBeenCalledWith('Your waitlist application has been approved.');
    });

    test('tells a rejected applicant without applying again', async () => {
        api.getAiWhitelistStatus.mockResolvedValue({ status: 'rejected' });
        renderModal();

        await act(async () => fireEvent.click(screen.getByRole('button', { name: /Join the waitlist/ })));

        expect(api.joinAiWhitelist).not.toHaveBeenCalled();
        expect(toasts.enqueueWarningMessage).toHaveBeenCalledWith('Your waitlist application was not approved.');
    });

    test('shows an error toast when the waitlist request fails', async () => {
        api.getAiWhitelistStatus.mockRejectedValue(new Error('down'));
        renderModal();

        await act(async () => fireEvent.click(screen.getByRole('button', { name: /Join the waitlist/ })));

        expect(toasts.enqueueErrorMessage).toHaveBeenCalledWith('Failed to join the waitlist.', expect.anything());
    });
});
