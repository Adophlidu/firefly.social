import { afterEach, describe, expect, it } from 'vitest';

import { createChatReducer, setPendingOptimisticUserTurn } from '#/lib/chatReducer.js';

const meta = { at: '2026-01-01T00:00:00.000Z', id: 'evt-1' };

afterEach(() => {
    setPendingOptimisticUserTurn(null);
});

describe('createChatReducer', () => {
    it('replaces projected messages with the /clear command when the history is cleared', () => {
        const reducer = createChatReducer();
        const withUser = reducer.reduce(reducer.initial(), {
            type: 'message.received',
            data: { message: 'hello', sequence: 0, turnId: 'turn-1' },
            meta,
        });
        expect(withUser.messages).toHaveLength(1);

        const cleared = reducer.reduce(withUser, {
            type: 'context.cleared',
            data: { sequence: 1, sessionId: 'ses-1', turnId: 'turn-1' },
            meta: { ...meta, id: 'evt-2' },
        });
        expect(cleared.messages).toEqual([
            {
                id: 'command:clear:evt-2',
                role: 'user',
                parts: [{ type: 'text', text: '/clear' }],
                metadata: { status: 'complete' },
            },
        ]);
    });

    it('projects messages that arrive after a clear', () => {
        const reducer = createChatReducer();
        const afterClear = reducer.reduce(reducer.initial(), {
            type: 'context.cleared',
            data: { sequence: 1, sessionId: 'ses-1', turnId: 'turn-1' },
            meta,
        });
        const next = reducer.reduce(afterClear, {
            type: 'message.received',
            data: { message: 'again', sequence: 2, turnId: 'turn-2' },
            meta: { ...meta, id: 'evt-2' },
        });
        expect(next.messages).toHaveLength(2);
        expect(next.messages[0]?.id).toBe('command:clear:evt-1');
        expect(next.messages[1]?.parts).toEqual([{ state: 'done', text: 'again', type: 'text' }]);
    });

    it('appends the /compact command and keeps the thread above it', () => {
        const reducer = createChatReducer();
        const withUser = reducer.reduce(reducer.initial(), {
            type: 'message.received',
            data: { message: 'hello', sequence: 0, turnId: 'turn-1' },
            meta,
        });

        const compacted = reducer.reduce(withUser, {
            type: 'compaction.completed',
            data: { modelId: 'm', sequence: 1, sessionId: 'ses-1', stepIndex: 0, turnId: 'turn-2' },
            meta: { ...meta, id: 'evt-2' },
        });

        expect(compacted.messages.map((message) => message.id)).toEqual([
            withUser.messages[0]?.id,
            'command:compact:evt-2',
        ]);
        expect(compacted.messages[1]).toMatchObject({
            role: 'user',
            parts: [{ type: 'text', text: '/compact' }],
            metadata: { status: 'complete' },
        });
    });

    it('leaves an in-turn compaction out of the thread', () => {
        const reducer = createChatReducer();
        const withUser = reducer.reduce(reducer.initial(), {
            type: 'message.received',
            data: { message: 'hello', sequence: 0, turnId: 'turn-1' },
            meta,
        });

        const compacted = reducer.reduce(withUser, {
            type: 'compaction.completed',
            data: { modelId: 'm', sequence: 1, sessionId: 'ses-1', stepIndex: 0, turnId: 'turn-1' },
            meta: { ...meta, id: 'evt-2' },
        });

        expect(compacted.messages).toBe(withUser.messages);
    });

    it('projects messages that arrive after a compact', () => {
        const reducer = createChatReducer();
        const afterCompact = reducer.reduce(reducer.initial(), {
            type: 'compaction.completed',
            data: { modelId: 'm', sequence: 1, sessionId: 'ses-1', stepIndex: 0, turnId: 'turn-1' },
            meta,
        });
        const next = reducer.reduce(afterCompact, {
            type: 'message.received',
            data: { message: 'again', sequence: 2, turnId: 'turn-2' },
            meta: { ...meta, id: 'evt-2' },
        });

        expect(next.messages).toHaveLength(2);
        expect(next.messages[0]?.id).toBe('command:compact:evt-1');
        expect(next.messages[1]?.parts).toEqual([{ state: 'done', text: 'again', type: 'text' }]);
    });

    it('keeps file parts on the optimistic user row instead of the [file] summary', () => {
        setPendingOptimisticUserTurn({
            text: 'what is this?',
            files: [{ mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png', size: 12 }],
        });
        const reducer = createChatReducer();
        const submitted = reducer.reduce(reducer.initial(), {
            type: 'client.message.submitted',
            data: {
                createdAt: 1,
                message: 'what is this?\n[file: shot.png]',
                submissionId: 'sub-1',
            },
        });

        expect(submitted.messages[0]?.parts).toEqual([
            { type: 'text', text: 'what is this?' },
            { type: 'file', mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png', size: 12 },
        ]);
    });

    it('clears stashed file parts after the server confirms the user turn', () => {
        setPendingOptimisticUserTurn({
            text: 'what is this?',
            files: [{ mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png' }],
        });
        const reducer = createChatReducer();
        const submitted = reducer.reduce(reducer.initial(), {
            type: 'client.message.submitted',
            data: {
                createdAt: 1,
                message: 'what is this?\n[file: shot.png]',
                submissionId: 'sub-1',
            },
        });
        reducer.reduce(submitted, {
            type: 'message.received',
            data: {
                message: 'what is this?',
                sequence: 0,
                turnId: 'turn-1',
                parts: [
                    { type: 'text', text: 'what is this?' },
                    { type: 'file', mediaType: 'image/png', url: 'https://cdn.example/shot.png', filename: 'shot.png' },
                ],
            },
            meta,
        });

        const next = reducer.reduce(reducer.initial(), {
            type: 'client.message.submitted',
            data: { createdAt: 2, message: 'plain text', submissionId: 'sub-2' },
        });
        expect(next.messages[0]?.parts).toEqual([{ type: 'text', text: 'plain text' }]);
    });
    it('keeps the local preview url when the received echo drops a data: url', () => {
        setPendingOptimisticUserTurn({
            text: '',
            files: [
                { mediaType: 'image/png', url: 'blob:shot', filename: 'shot.png' },
                { mediaType: 'application/pdf', url: 'blob:doc', filename: 'doc.pdf' },
            ],
        });
        const reducer = createChatReducer();
        const submitted = reducer.reduce(reducer.initial(), {
            type: 'client.message.submitted',
            data: { createdAt: 1, message: '[file: shot.png]', submissionId: 'sub-1' },
        });
        const received = reducer.reduce(submitted, {
            type: 'message.received',
            data: {
                message: '[file: shot.png (image/png)]',
                sequence: 0,
                turnId: 'turn-1',
                parts: [
                    { type: 'file', mediaType: 'image/png', filename: 'shot.png' },
                    { type: 'file', mediaType: 'application/pdf', filename: 'doc.pdf' },
                ],
            },
            meta,
        });

        const user = received.messages.find((message) => message.id === 'evt-1:user');
        expect(user?.parts).toEqual([
            { type: 'file', mediaType: 'image/png', filename: 'shot.png', url: 'blob:shot', size: undefined },
            { type: 'file', mediaType: 'application/pdf', filename: 'doc.pdf', url: 'blob:doc', size: undefined },
        ]);
    });

    it('keeps the local preview url over the authenticated library url in the received echo', () => {
        setPendingOptimisticUserTurn({
            text: 'what is this?',
            files: [{ mediaType: 'image/png', url: 'blob:shot', filename: 'image.png' }],
        });
        const reducer = createChatReducer();
        const submitted = reducer.reduce(reducer.initial(), {
            type: 'client.message.submitted',
            data: { createdAt: 1, message: 'what is this?\n[file: image.png]', submissionId: 'sub-1' },
        });
        const receivedImage = {
            type: 'message.received',
            data: {
                message: 'what is this?',
                sequence: 0,
                turnId: 'turn-1',
                parts: [
                    { type: 'text', text: 'what is this?' },
                    {
                        type: 'file',
                        mediaType: 'image/png',
                        url: 'https://agent.example/api/artifacts/art-1/content?version=1',
                        filename: 'image.png',
                    },
                ],
            },
            meta,
        } as const;
        const imageUrl = (data: ReturnType<typeof reducer.initial>) =>
            data.messages.find((message) => message.id === 'evt-1:user')?.parts.find((part) => part.type === 'file')
                ?.url;

        expect(imageUrl(reducer.reduce(submitted, receivedImage))).toBe('blob:shot');
        // eve's replay of the same echo.
        expect(imageUrl(reducer.reduce(reducer.initial(), receivedImage))).toBe('blob:shot');
    });

    it('keeps earlier thumbnails when eve replays the events for the next send', () => {
        const reducer = createChatReducer();
        const receivedImage = {
            type: 'message.received',
            data: {
                message: '[file: shot.png (image/png)]',
                sequence: 0,
                turnId: 'turn-1',
                parts: [{ type: 'file', mediaType: 'image/png', filename: 'shot.png' }],
            },
            meta,
        } as const;
        const imageUrl = (data: ReturnType<typeof reducer.initial>, id: string) =>
            data.messages.find((message) => message.id === id)?.parts.find((part) => part.type === 'file')?.url;

        setPendingOptimisticUserTurn({
            text: '',
            files: [{ mediaType: 'image/png', url: 'blob:first', filename: 'shot.png' }],
        });
        let data = reducer.reduce(reducer.initial(), {
            type: 'client.message.submitted',
            data: { createdAt: 1, message: '[file: shot.png]', submissionId: 'sub-1' },
        });
        data = reducer.reduce(data, receivedImage);
        expect(imageUrl(data, 'evt-1:user')).toBe('blob:first');

        // Second send, with its own image. eve withdraws the optimistic row by
        // rebuilding the projection from scratch, replaying every earlier event.
        setPendingOptimisticUserTurn({
            text: '',
            files: [{ mediaType: 'image/png', url: 'blob:second', filename: 'other.png' }],
        });
        data = reducer.reduce(data, {
            type: 'client.message.submitted',
            data: { createdAt: 2, message: '[file: other.png]', submissionId: 'sub-2' },
        });
        data = reducer.reduce(reducer.initial(), receivedImage);
        expect(imageUrl(data, 'evt-1:user')).toBe('blob:first');

        data = reducer.reduce(data, {
            type: 'message.received',
            data: {
                message: '[file: other.png (image/png)]',
                sequence: 2,
                turnId: 'turn-2',
                parts: [{ type: 'file', mediaType: 'image/png', filename: 'other.png' }],
            },
            meta: { ...meta, id: 'evt-2' },
        });
        expect(imageUrl(data, 'evt-1:user')).toBe('blob:first');
        expect(imageUrl(data, 'evt-2:user')).toBe('blob:second');

        // A later replay (text-only send) reproduces both.
        data = reducer.reduce(reducer.initial(), receivedImage);
        data = reducer.reduce(data, {
            type: 'message.received',
            data: {
                message: '[file: other.png (image/png)]',
                sequence: 2,
                turnId: 'turn-2',
                parts: [{ type: 'file', mediaType: 'image/png', filename: 'other.png' }],
            },
            meta: { ...meta, id: 'evt-2' },
        });
        expect(imageUrl(data, 'evt-1:user')).toBe('blob:first');
        expect(imageUrl(data, 'evt-2:user')).toBe('blob:second');
    });

    it('keeps file parts on a failed row across a replay', () => {
        const reducer = createChatReducer();
        setPendingOptimisticUserTurn({
            text: 'what is this?',
            files: [{ mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png' }],
        });
        reducer.reduce(reducer.initial(), {
            type: 'client.message.submitted',
            data: { createdAt: 1, message: 'what is this?\n[file: shot.png]', submissionId: 'sub-1' },
        });
        setPendingOptimisticUserTurn(null);

        const failed = reducer.reduce(reducer.initial(), {
            type: 'client.message.failed',
            data: {
                createdAt: 1,
                error: { message: 'offline' },
                message: 'what is this?\n[file: shot.png]',
                submissionId: 'sub-1',
            },
        });
        expect(failed.messages[0]?.parts).toEqual([
            { type: 'text', text: 'what is this?' },
            { type: 'file', mediaType: 'image/png', url: 'blob:preview', filename: 'shot.png', size: undefined },
        ]);
    });
});
