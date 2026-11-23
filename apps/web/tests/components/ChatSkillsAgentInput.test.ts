/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatSkillsAgentInput } from '#/components/ChatSkillsAgentInput.js';
import type { ChatSettingsTurnOptions } from '#/providers/firefly/agent/ChatSettingsTurnApi.js';

const { turn, invalidateChatSkills, invalidateAiQuota } = vi.hoisted(() => ({
    turn: { runChatSettingsTurn: vi.fn() },
    invalidateChatSkills: vi.fn(),
    invalidateAiQuota: vi.fn(),
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('#/hooks/useChatSkills.js', () => ({ invalidateChatSkills }));
vi.mock('#/hooks/useChatAccess.js', () => ({ invalidateAiQuota }));
vi.mock('#/providers/firefly/agent/ChatSettingsTurnApi.js', () => turn);

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

function type(text: string) {
    fireEvent.change(screen.getByLabelText('Describe a skill or paste a skill link'), { target: { value: text } });
}

describe('ChatSkillsAgentInput', () => {
    test('sends what the user typed on the skills channel and reloads the list', async () => {
        turn.runChatSettingsTurn.mockResolvedValue(undefined);
        render(createElement(ChatSkillsAgentInput));

        type('Summarize my portfolio every Monday');
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send' })));

        expect(turn.runChatSettingsTurn).toHaveBeenCalledWith(
            'Summarize my portfolio every Monday',
            expect.objectContaining({ channel: 'skills' }),
        );
        await waitFor(() => expect(invalidateChatSkills).toHaveBeenCalled());
        expect(invalidateAiQuota).toHaveBeenCalled();
    });

    test('shows the install card in place and answers with the chosen option', async () => {
        let answered: unknown;
        turn.runChatSettingsTurn.mockImplementation(async (_text: string, options: ChatSettingsTurnOptions) => {
            answered = await options.onInteraction?.({
                interactionId: 'int_1',
                request: {
                    kind: 'question',
                    title: 'Install skill',
                    prompt: 'pdf: read PDFs',
                    options: [
                        { id: 'install', label: 'Install', style: 'primary' },
                        { id: 'cancel', label: 'Cancel' },
                    ],
                },
            });
        });
        render(createElement(ChatSkillsAgentInput));

        type('npx skills add owner/repo --skill pdf');
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send' })));

        expect(await screen.findByText('pdf: read PDFs')).toBeTruthy();
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Install' })));

        await waitFor(() => expect(answered).toEqual({ optionId: 'install' }));
        await waitFor(() => expect(screen.queryByText('pdf: read PDFs')).toBeNull());
        expect(invalidateChatSkills).toHaveBeenCalled();
    });

    test('shows the error and still reloads when the turn fails', async () => {
        turn.runChatSettingsTurn.mockRejectedValue(new Error('usage limit reached'));
        render(createElement(ChatSkillsAgentInput));

        type('weekly report');
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Send' })));

        expect(await screen.findByText('usage limit reached')).toBeTruthy();
        expect(invalidateChatSkills).toHaveBeenCalled();
    });
});
