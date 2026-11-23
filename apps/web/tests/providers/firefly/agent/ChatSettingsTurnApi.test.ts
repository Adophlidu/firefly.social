import { afterEach, describe, expect, test, vi } from 'vitest';

import { runChatSettingsTurn } from '#/providers/firefly/agent/ChatSettingsTurnApi.js';

vi.mock('@dimensiondev/utils/chatPreferences', () => ({
    readChatPreferences: () => ({ defaultModel: 'smart' }),
}));

vi.mock('#/providers/firefly/agent/EveApi.js', () => ({
    eveHost: () => 'https://agent.test',
    eveAuthHeaders: async () => ({ Authorization: 'Bearer tok' }),
}));

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

const encoder = new TextEncoder();

function line(value: unknown) {
    return encoder.encode(`${JSON.stringify(value)}\n`);
}

function facts(...events: unknown[]) {
    return line({ at: '2026-11-23T00:00:00.000Z', facts: events });
}

function accepted() {
    return new Response(JSON.stringify({ ok: true, sessionId: 'wrun_skills' }), { status: 202 });
}

function streamOf(...chunks: Uint8Array[]) {
    return new Response(
        new ReadableStream<Uint8Array>({
            start(controller) {
                for (const chunk of chunks) controller.enqueue(chunk);
                controller.close();
            },
        }),
        { status: 200 },
    );
}

const installCard = {
    interactionId: 'int_1',
    subject: { callId: 'call_1' },
    request: {
        kind: 'question',
        title: 'Install skill',
        prompt: 'pdf: read PDFs',
        options: [
            { id: 'install', label: 'Install', style: 'primary' },
            { id: 'cancel', label: 'Cancel' },
        ],
    },
};

describe('runChatSettingsTurn', () => {
    test('opens a session on the given channel and settles on an eve 1.0 turn.settled fact', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(accepted())
            .mockResolvedValueOnce(
                streamOf(
                    line({ $eve: 'heartbeat' }),
                    facts({ type: 'turn.started', data: { turnId: 't1' } }),
                    line({ progress: { kind: 'text', delta: 'Saved' } }),
                    facts({ type: 'turn.settled', data: { turnId: 't1', outcome: 'completed' } }),
                ),
            );
        vi.stubGlobal('fetch', fetchMock);

        await runChatSettingsTurn('  write a weekly report skill  ', { channel: 'skills' });

        expect(fetchMock).toHaveBeenNthCalledWith(
            1,
            'https://agent.test/eve/v1/session',
            expect.objectContaining({
                method: 'POST',
                headers: expect.objectContaining({ 'x-firefly-channel': 'skills', 'x-firefly-model': 'smart' }),
                body: JSON.stringify({ message: 'write a weekly report skill' }),
            }),
        );
        expect(fetchMock).toHaveBeenNthCalledWith(
            2,
            'https://agent.test/eve/v1/session/wrun_skills/stream',
            expect.anything(),
        );
    });

    test('surfaces the error of a turn that did not complete', async () => {
        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValueOnce(accepted())
                .mockResolvedValueOnce(
                    streamOf(
                        facts({
                            type: 'turn.settled',
                            data: { outcome: 'failed', error: { code: 'x', message: 'usage limit reached' } },
                        }),
                    ),
                ),
        );

        await expect(runChatSettingsTurn('hi', { channel: 'skills' })).rejects.toThrow('usage limit reached');
    });

    test('fails on a card when the caller cannot show one', async () => {
        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValueOnce(accepted())
                .mockResolvedValueOnce(
                    streamOf(
                        facts(
                            { type: 'interaction.opened', data: installCard },
                            { type: 'turn.paused', data: { awaiting: [{ interactionId: 'int_1' }] } },
                        ),
                    ),
                ),
        );

        await expect(runChatSettingsTurn('install it', { channel: 'memory' })).rejects.toThrow(/asked a question/);
    });

    test('answers a card in place and keeps following the same turn', async () => {
        let resume: (() => void) | undefined;
        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(
                    facts(
                        { type: 'interaction.opened', data: installCard },
                        { type: 'turn.paused', data: { awaiting: [{ interactionId: 'int_1' }] } },
                    ),
                );
                resume = () => {
                    controller.enqueue(
                        facts(
                            { type: 'interaction.settled', data: { interactionId: 'int_1', outcome: 'accepted' } },
                            { type: 'turn.settled', data: { outcome: 'completed' } },
                        ),
                    );
                    controller.close();
                };
            },
        });

        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(accepted())
            .mockResolvedValueOnce(new Response(stream, { status: 200 }))
            .mockImplementationOnce(async () => {
                resume?.();
                return new Response(JSON.stringify({ ok: true }), { status: 202 });
            });
        vi.stubGlobal('fetch', fetchMock);

        const onInteraction = vi.fn().mockResolvedValue({ optionId: 'install' });
        await runChatSettingsTurn('npx skills add owner/repo --skill pdf', { channel: 'skills', onInteraction });

        expect(onInteraction).toHaveBeenCalledWith({ interactionId: 'int_1', request: installCard.request });
        expect(fetchMock).toHaveBeenNthCalledWith(
            3,
            'https://agent.test/eve/v1/session/wrun_skills',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({ answers: [{ interactionId: 'int_1', optionId: 'install' }] }),
            }),
        );
    });

    test('reconnects from its cursor when the stream lease ends', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(accepted())
            .mockResolvedValueOnce(
                streamOf(facts({ type: 'turn.started', data: {} }), line({ $eve: 'stream.lease-ended' })),
            )
            .mockResolvedValueOnce(streamOf(facts({ type: 'turn.settled', data: { outcome: 'completed' } })));
        vi.stubGlobal('fetch', fetchMock);

        await runChatSettingsTurn('hi', { channel: 'skills' });

        expect(fetchMock).toHaveBeenNthCalledWith(
            3,
            'https://agent.test/eve/v1/session/wrun_skills/stream?startIndex=1',
            expect.anything(),
        );
    });
});
