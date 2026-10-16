/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatInviteCodeModal } from '#/components/ChatInviteCodeModal.js';

const { api, toasts, setQueryData } = vi.hoisted(() => ({
    api: { redeemChatInviteCode: vi.fn(), joinChatWaitlist: vi.fn() },
    toasts: { enqueueErrorMessage: vi.fn(), enqueueSuccessMessage: vi.fn(), enqueueWarningMessage: vi.fn() },
    setQueryData: vi.fn(),
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('@dimensiondev/assets/key-outlined.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/lock-outlined.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/libs/ChatAccessApi.js', () => api);
vi.mock('#/helpers/enqueueMessage.js', () => toasts);
vi.mock('#/configs/queryClient.js', () => ({ queryClient: { setQueryData } }));

function renderModal() {
    render(createElement(ChatInviteCodeModal, { fireflyUID: '42' }));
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
    test('keeps Unlock Access disabled until the trimmed code is non-empty', () => {
        const { input, submit } = renderModal();
        expect(submit.disabled).toBe(true);

        fireEvent.change(input, { target: { value: '   ' } });
        expect(submit.disabled).toBe(true);

        fireEvent.change(input, { target: { value: ' code ' } });
        expect(submit.disabled).toBe(false);
    });

    test('submits the trimmed code on Enter, shows Verifying and ignores repeat submits', async () => {
        let resolve!: (value: { redeemed: boolean }) => void;
        api.redeemChatInviteCode.mockReturnValue(new Promise((r) => (resolve = r)));
        const { input } = renderModal();

        fireEvent.change(input, { target: { value: ' FIREFLY-AI-ALPHA ' } });
        await act(async () => fireEvent.submit(input.form!));
        await act(async () => fireEvent.submit(input.form!));

        expect(api.redeemChatInviteCode).toHaveBeenCalledTimes(1);
        expect(api.redeemChatInviteCode).toHaveBeenCalledWith('FIREFLY-AI-ALPHA');
        expect(screen.getByText('Verifying...')).toBeTruthy();

        await act(async () => resolve({ redeemed: true }));
        expect(toasts.enqueueSuccessMessage).toHaveBeenCalledWith('🎉 Access unlocked!');
        expect(setQueryData).toHaveBeenCalledWith(['chat-access', '42'], true);
    });

    test('clears the input and shows an error toast for an invalid code', async () => {
        api.redeemChatInviteCode.mockResolvedValue({ redeemed: false });
        const { input } = renderModal();

        fireEvent.change(input, { target: { value: 'nope' } });
        await act(async () => fireEvent.submit(input.form!));

        expect(input.value).toBe('');
        expect(toasts.enqueueErrorMessage).toHaveBeenCalledWith(
            'Invalid or expired invite code. Please try again.',
            expect.anything(),
        );
        expect(setQueryData).not.toHaveBeenCalled();
    });

    test('keeps the input when the request fails', async () => {
        api.redeemChatInviteCode.mockRejectedValue(new Error('network'));
        const { input } = renderModal();

        fireEvent.change(input, { target: { value: 'code' } });
        await act(async () => fireEvent.submit(input.form!));

        expect(input.value).toBe('code');
        expect(toasts.enqueueErrorMessage).toHaveBeenCalledWith('Failed to verify the invite code.', expect.anything());
    });

    test('pastes the trimmed clipboard text', async () => {
        Object.assign(navigator, { clipboard: { readText: vi.fn().mockResolvedValue('  PASTED \n') } });
        const { input } = renderModal();

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'PASTE' })));

        expect(input.value).toBe('PASTED');
    });

    test('ignores a denied clipboard', async () => {
        Object.assign(navigator, { clipboard: { readText: vi.fn().mockRejectedValue(new Error('denied')) } });
        const { input } = renderModal();

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'PASTE' })));

        expect(input.value).toBe('');
    });

    test('shows a success toast on the first waitlist join and a warning on repeats', async () => {
        api.joinChatWaitlist.mockResolvedValueOnce({ joined: true }).mockResolvedValueOnce({ joined: false });
        renderModal();
        const link = screen.getByRole('button', { name: /Join the waitlist/ });

        await act(async () => fireEvent.click(link));
        expect(toasts.enqueueSuccessMessage).toHaveBeenCalledWith("You're on the waitlist!");

        await act(async () => fireEvent.click(link));
        expect(toasts.enqueueWarningMessage).toHaveBeenCalledWith('You are on the waitlist.');
        expect(screen.getByLabelText('Invite code')).toBeTruthy();
    });
});
