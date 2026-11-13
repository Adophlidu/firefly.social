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

function renderFlow(code: string) {
    const onDone = vi.fn();
    render(createElement(ChatRedeemCodeFromUrl, { code, onDone }));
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
        expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Start chatting' }));
        expect(onDone).toHaveBeenCalledTimes(1);
    });

    test('reports a redeemed code as redeemed even when the quota refresh fails', async () => {
        api.redeemAiCode.mockResolvedValue(REDEEMED);
        invalidateAiQuota.mockRejectedValue(new TypeError('Failed to fetch'));
        renderFlow('a1B2c3');

        await act(async () => {});
        expect(screen.getByText('Invite code redeemed')).toBeTruthy();
        expect(screen.queryByText('Invite code could not be redeemed')).toBeNull();
    });

    test('keeps a failed code until it is closed, so the gate can open the grant modal', async () => {
        api.redeemAiCode.mockRejectedValue(
            new FetchError('failed', '/v1/ai/redeem-code', 400, '', JSON.stringify({ code: 40001, error: ['x'] })),
        );
        const { onDone } = renderFlow('a1B2c3');

        await act(async () => {});
        expect(onDone).not.toHaveBeenCalled();
        expect(toasts.enqueueErrorMessage).not.toHaveBeenCalled();
        expect(screen.getByText('Invite code could not be redeemed')).toBeTruthy();
        expect(screen.getByRole('alert').textContent).toBe('Failed to verify the invite code.');
        expect(screen.queryByLabelText('Invite code')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Start chatting' })).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onDone).toHaveBeenCalledTimes(1);
    });

    test('shows a malformed code without requesting, and leaves only when closed', () => {
        const { onDone } = renderFlow('nope');

        expect(api.redeemAiCode).not.toHaveBeenCalled();
        expect(onDone).not.toHaveBeenCalled();
        expect(toasts.enqueueErrorMessage).not.toHaveBeenCalled();
        expect(screen.getByRole('alert').textContent).toBe('The invite code in this link is not valid.');
        expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Start chatting' })).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onDone).toHaveBeenCalledTimes(1);
    });
});
