/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatRedeemCodeModal } from '#/components/ChatRedeemCodeModal.js';

const { redeemCode, toasts } = vi.hoisted(() => ({
    redeemCode: vi.fn(),
    toasts: { enqueueInfoMessage: vi.fn(), enqueueSuccessMessage: vi.fn() },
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
vi.mock('#/hooks/useRedeemAiCode.js', () => ({ useRedeemAiCode: () => [{ loading: false }, redeemCode] }));

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ChatRedeemCodeModal', () => {
    async function submit(code: string) {
        const input = screen.getByLabelText('Invite code') as HTMLInputElement;
        fireEvent.change(input, { target: { value: code } });
        await act(async () => fireEvent.submit(input.form!));
        return input;
    }

    test('redeems a code, then closes', async () => {
        redeemCode.mockResolvedValueOnce({ alreadyRedeemed: false });
        const onClose = vi.fn();
        render(createElement(ChatRedeemCodeModal, { open: true, onClose }));

        const input = await submit('a1b2c3');
        expect(redeemCode).toHaveBeenCalledWith('A1B2C3');
        expect(toasts.enqueueSuccessMessage).toHaveBeenCalledWith('Invite code redeemed.');
        expect(input.value).toBe('');
        expect(onClose).toHaveBeenCalled();
    });

    test('tells a repeat redemption apart', async () => {
        redeemCode.mockResolvedValueOnce({ alreadyRedeemed: true });
        render(createElement(ChatRedeemCodeModal, { open: true, onClose: vi.fn() }));

        await submit('a1b2c3');
        expect(toasts.enqueueInfoMessage).toHaveBeenCalledWith('You have already redeemed this invite code.');
    });

    test('stays open when the redemption fails', async () => {
        redeemCode.mockResolvedValueOnce(null);
        const onClose = vi.fn();
        render(createElement(ChatRedeemCodeModal, { open: true, onClose }));

        await submit('a1b2c3');
        expect(onClose).not.toHaveBeenCalled();
    });
});
