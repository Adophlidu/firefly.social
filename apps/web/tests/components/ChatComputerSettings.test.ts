/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatComputerSettings } from '#/components/ChatComputerSettings.js';
import { EveApiError } from '#/providers/firefly/agent/EveApi.js';

const {
    openAndWaitForCloseConfirmModal,
    resetChatSandbox,
    enqueueErrorMessage,
    enqueueInfoMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
} = vi.hoisted(() => ({
    openAndWaitForCloseConfirmModal: vi.fn(),
    resetChatSandbox: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    enqueueInfoMessage: vi.fn(),
    enqueueMessageFromError: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/controllers/openConfirmModal.js', () => ({ openAndWaitForCloseConfirmModal }));
vi.mock('#/providers/firefly/agent/ChatSandboxApi.js', () => ({ resetChatSandbox }));
vi.mock('#/providers/firefly/agent/EveApi.js', () => ({
    EveApiError: class extends Error {
        constructor(
            message: string,
            readonly status: number,
        ) {
            super(message);
        }
    },
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueErrorMessage,
    enqueueInfoMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
}));

function clickButton(name: string) {
    // The row label and the button share their text; the button is the last match.
    const buttons = screen.getAllByRole('button', { name });
    fireEvent.click(buttons[buttons.length - 1]);
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ChatComputerSettings', () => {
    test('restarts after one confirmation', async () => {
        openAndWaitForCloseConfirmModal.mockResolvedValue(true);
        resetChatSandbox.mockResolvedValue({ mode: 'restart', found: true });
        render(createElement(ChatComputerSettings));

        clickButton('Restart');

        await waitFor(() => expect(enqueueSuccessMessage).toHaveBeenCalledWith('Computer restarted'));
        expect(openAndWaitForCloseConfirmModal).toHaveBeenCalledTimes(1);
        expect(resetChatSandbox).toHaveBeenCalledWith('restart');
    });

    test('rebuild asks once and stops when the answer is no', async () => {
        openAndWaitForCloseConfirmModal.mockResolvedValue(false);
        render(createElement(ChatComputerSettings));

        clickButton('Rebuild');

        await waitFor(() => expect(openAndWaitForCloseConfirmModal).toHaveBeenCalledTimes(1));
        expect(resetChatSandbox).not.toHaveBeenCalled();
    });

    test('rebuilds after one confirmation', async () => {
        openAndWaitForCloseConfirmModal.mockResolvedValue(true);
        resetChatSandbox.mockResolvedValue({ mode: 'rebuild', found: true });
        render(createElement(ChatComputerSettings));

        clickButton('Rebuild');

        await waitFor(() => expect(enqueueSuccessMessage).toHaveBeenCalledWith('Computer rebuilt'));
        expect(openAndWaitForCloseConfirmModal).toHaveBeenCalledTimes(1);
        expect(resetChatSandbox).toHaveBeenCalledWith('rebuild');
    });

    test('reports the mode the server actually ran', async () => {
        openAndWaitForCloseConfirmModal.mockResolvedValue(true);
        resetChatSandbox.mockResolvedValue({ mode: 'rebuild', found: true });
        render(createElement(ChatComputerSettings));

        clickButton('Restart');

        await waitFor(() => expect(enqueueSuccessMessage).toHaveBeenCalledWith('Computer rebuilt'));
    });

    test('tells the user there was nothing to reset', async () => {
        openAndWaitForCloseConfirmModal.mockResolvedValue(true);
        resetChatSandbox.mockResolvedValue({ mode: 'restart', found: false });
        render(createElement(ChatComputerSettings));

        clickButton('Restart');

        await waitFor(() => expect(enqueueInfoMessage).toHaveBeenCalled());
        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
    });

    test('asks to try later on a 502', async () => {
        openAndWaitForCloseConfirmModal.mockResolvedValue(true);
        resetChatSandbox.mockRejectedValue(new EveApiError('provider failed', 502));
        render(createElement(ChatComputerSettings));

        clickButton('Restart');

        await waitFor(() =>
            expect(enqueueErrorMessage).toHaveBeenCalledWith("Can't reset your computer right now. Try again later."),
        );
        expect(enqueueMessageFromError).not.toHaveBeenCalled();
    });
});
