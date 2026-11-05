/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatRedeemCodeFromUrl } from '#/components/ChatRedeemCodeFromUrl.js';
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

function renderFlow(code: string, hasAccess = false) {
    const onDone = vi.fn();
    render(createElement(ChatRedeemCodeFromUrl, { code, hasAccess, onDone }));
    return { onDone };
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ChatRedeemCodeFromUrl', () => {
    test('redeems the link code once, then offers to start chatting', async () => {
        let resolve!: (value: typeof REDEEMED) => void;
        api.redeemAiCode.mockReturnValue(new Promise((r) => (resolve = r)));
        const { onDone } = renderFlow(' a1B2c3 ');

        expect(api.redeemAiCode).toHaveBeenCalledTimes(1);
        expect(api.redeemAiCode).toHaveBeenCalledWith('a1B2c3');
        expect(screen.getByText('Redeeming your invite code...')).toBeTruthy();

        await act(async () => resolve(REDEEMED));
        expect(screen.getByText('Invite code redeemed')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Start chatting' }));
        expect(onDone).toHaveBeenCalledTimes(1);
    });

    test('leaves the dialog for the grant modal when a user without access fails', async () => {
        api.redeemAiCode.mockRejectedValue(
            new FetchError('failed', '/v1/ai/redeem-code', 400, '', JSON.stringify({ code: 40001, error: ['x'] })),
        );
        const { onDone } = renderFlow('a1B2c3');

        await act(async () => {});
        expect(onDone).toHaveBeenCalledTimes(1);
        expect(toasts.enqueueErrorMessage).toHaveBeenCalledWith('Failed to verify the invite code.', {
            noReport: true,
        });
        expect(screen.queryByLabelText('Invite code')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();
    });

    test('keeps a failed code on this dialog for a user who already has access', async () => {
        api.redeemAiCode.mockRejectedValue(
            new FetchError('failed', '/v1/ai/redeem-code', 400, '', JSON.stringify({ code: 40001, error: ['x'] })),
        );
        const { onDone } = renderFlow('a1B2c3', true);

        await act(async () => {});
        expect(onDone).not.toHaveBeenCalled();
        expect(screen.getByText('Invite code could not be redeemed')).toBeTruthy();
        expect(screen.getByRole('alert').textContent).toBe('Failed to verify the invite code.');
        expect(screen.queryByLabelText('Invite code')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Start chatting' }));
        expect(onDone).toHaveBeenCalledTimes(1);
    });

    test('skips the request for a malformed code and leaves users without access', () => {
        const { onDone } = renderFlow('nope');

        expect(api.redeemAiCode).not.toHaveBeenCalled();
        expect(onDone).toHaveBeenCalledTimes(1);
        expect(toasts.enqueueErrorMessage).toHaveBeenCalledWith('The invite code in this link is not valid.', {
            noReport: true,
        });
        expect(screen.queryByLabelText('Invite code')).toBeNull();
    });

    test('shows a malformed code on this dialog for a user who already has access', () => {
        const { onDone } = renderFlow('nope', true);

        expect(api.redeemAiCode).not.toHaveBeenCalled();
        expect(onDone).not.toHaveBeenCalled();
        expect(screen.getByRole('alert').textContent).toBe('The invite code in this link is not valid.');
        expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();
    });
});
