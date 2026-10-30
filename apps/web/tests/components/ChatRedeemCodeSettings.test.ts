/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatRedeemCodeSettings } from '#/components/ChatRedeemCodeSettings.js';

const { redeemCode, toasts } = vi.hoisted(() => ({
    redeemCode: vi.fn(),
    toasts: { enqueueInfoMessage: vi.fn(), enqueueSuccessMessage: vi.fn() },
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/helpers/enqueueMessage.js', () => toasts);
vi.mock('#/hooks/useRedeemAiCode.js', () => ({ useRedeemAiCode: () => [{ loading: false }, redeemCode] }));
vi.mock('#/hooks/useChatAccess.js', () => ({
    useAiRedemptions: () => ({ data: [], error: null, isLoading: false, refetch: vi.fn() }),
}));

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ChatRedeemCodeSettings', () => {
    async function submit(code: string) {
        const input = screen.getByLabelText('Invite code') as HTMLInputElement;
        fireEvent.change(input, { target: { value: code } });
        await act(async () => fireEvent.submit(input.form!));
        return input;
    }

    test('redeems a code and stays on the page', async () => {
        redeemCode.mockResolvedValueOnce({ ok: true, result: { alreadyRedeemed: false } });
        const onBack = vi.fn();
        render(createElement(ChatRedeemCodeSettings, { onBack }));

        const input = await submit('a1b2c3');
        expect(redeemCode).toHaveBeenCalledWith('A1B2C3');
        expect(toasts.enqueueSuccessMessage).toHaveBeenCalledWith('Invite code redeemed.');
        expect(input.value).toBe('');
        expect(onBack).not.toHaveBeenCalled();
    });

    test('tells a repeat redemption apart without leaving', async () => {
        redeemCode.mockResolvedValueOnce({ ok: true, result: { alreadyRedeemed: true } });
        const onBack = vi.fn();
        render(createElement(ChatRedeemCodeSettings, { onBack }));

        await submit('a1b2c3');
        expect(toasts.enqueueInfoMessage).toHaveBeenCalledWith('You have already redeemed this invite code.');
        expect(onBack).not.toHaveBeenCalled();
    });

    test('clears the input on an invalid code and stays on the page', async () => {
        redeemCode.mockResolvedValueOnce({ ok: false, clearInput: true });
        const onBack = vi.fn();
        render(createElement(ChatRedeemCodeSettings, { onBack }));

        const input = await submit('a1b2c3');
        expect(input.value).toBe('');
        expect(onBack).not.toHaveBeenCalled();
    });

    test('keeps the input when a non-invalid failure should retain the code', async () => {
        redeemCode.mockResolvedValueOnce({ ok: false, clearInput: false });
        const onBack = vi.fn();
        render(createElement(ChatRedeemCodeSettings, { onBack }));

        const input = await submit('a1b2c3');
        expect(input.value).toBe('A1B2C3');
        expect(onBack).not.toHaveBeenCalled();
    });
});
