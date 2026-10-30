import { afterEach, describe, expect, test, vi } from 'vitest';

import { instructChatMemory, memoryInstructMessage } from '#/providers/firefly/agent/ChatMemoryInstructApi.js';

vi.mock('@dimensiondev/utils/chatPreferences', () => ({
    readChatPreferences: () => ({ defaultModel: 'flash' }),
}));

vi.mock('#/providers/firefly/agent/EveApi.js', () => ({
    eveHost: () => 'https://agent.test',
    eveAuthHeaders: async () => ({ Authorization: 'Bearer tok' }),
}));

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe('memoryInstructMessage', () => {
    test('passes free-form text through when no key is locked', () => {
        expect(memoryInstructMessage('  I prefer Base  ')).toBe('I prefer Base');
    });

    test('scopes an edit to one key without letting the model rename it', () => {
        const message = memoryInstructMessage('Use Arbitrum', 'main_chain');
        expect(message).toContain('key "main_chain"');
        expect(message).toContain('Do not rename the key');
        expect(message).toContain('Use Arbitrum');
    });
});

describe('instructChatMemory', () => {
    test('opens a memory-channel session and waits for the turn to settle', async () => {
        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(encoder.encode('{"type":"turn.started","data":{}}\n'));
                controller.enqueue(encoder.encode('{"type":"turn.completed","data":{"turnId":"t1"}}\n'));
                controller.close();
            },
        });

        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ ok: true, sessionId: 'wrun_memory' }), { status: 202 }),
            )
            .mockResolvedValueOnce(new Response(stream, { status: 200 }));
        vi.stubGlobal('fetch', fetchMock);

        await instructChatMemory('Remember Base');

        expect(fetchMock).toHaveBeenNthCalledWith(
            1,
            'https://agent.test/eve/v1/session',
            expect.objectContaining({
                method: 'POST',
                headers: expect.objectContaining({
                    Authorization: 'Bearer tok',
                    'x-firefly-channel': 'memory',
                    'x-firefly-model': 'flash',
                }),
                body: JSON.stringify({ message: 'Remember Base' }),
            }),
        );
        expect(fetchMock).toHaveBeenNthCalledWith(
            2,
            'https://agent.test/eve/v1/session/wrun_memory/stream',
            expect.objectContaining({
                headers: { Authorization: 'Bearer tok' },
            }),
        );
    });

    test('fails when the agent parks on an input request', async () => {
        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(encoder.encode('{"type":"turn.waiting","data":{"on":"input"}}\n'));
                controller.close();
            },
        });

        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValueOnce(
                    new Response(JSON.stringify({ ok: true, sessionId: 'wrun_memory' }), { status: 202 }),
                )
                .mockResolvedValueOnce(new Response(stream, { status: 200 })),
        );

        await expect(instructChatMemory('Remember Base')).rejects.toThrow(/asked a question/);
    });

    test('surfaces the create-session error body', async () => {
        vi.stubGlobal(
            'fetch',
            vi
                .fn()
                .mockResolvedValueOnce(
                    new Response(JSON.stringify({ ok: false, error: 'usage limit reached' }), { status: 402 }),
                ),
        );

        await expect(instructChatMemory('Remember Base')).rejects.toThrow('usage limit reached');
    });
});
