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

    test('falls back to the invite code modal with the reason when redeeming fails', async () => {
        api.redeemAiCode.mockRejectedValue(
            new FetchError('failed', '/v1/ai/redeem-code', 400, '', JSON.stringify({ code: 40001, error: ['x'] })),
        );
        renderFlow('a1B2c3');

        await act(async () => {});
        expect(screen.getByRole('alert').textContent).toBeTruthy();
        expect(screen.getByLabelText('Invite code')).toBeTruthy();
        expect(toasts.enqueueErrorMessage).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();
    });

    test('skips the request for a malformed code and lets users with access leave', () => {
        const { onDone } = renderFlow('nope', true);

        expect(api.redeemAiCode).not.toHaveBeenCalled();
        expect(screen.getByRole('alert').textContent).toBe('The invite code in this link is not valid.');

        fireEvent.click(screen.getByRole('button', { name: 'Skip for now' }));
        expect(onDone).toHaveBeenCalledTimes(1);
    });

    test('hides the invalid-link notice after a few seconds', () => {
        vi.useFakeTimers();
        try {
            renderFlow('nope');
            expect(screen.getByRole('alert').textContent).toBe('The invite code in this link is not valid.');

            act(() => vi.advanceTimersByTime(5000));

            expect(screen.queryByRole('alert')).toBeNull();
        } finally {
            vi.useRealTimers();
        }
    });
});
