import { afterEach, describe, expect, test } from 'vitest';

import { useChatPageContextStore } from '#/store/useChatPageContextStore.js';

const postTool = { name: '@firefly/social-post', payload: { id: '1' } };
const tokenTool = { name: '@firefly/token-card', payload: { symbol: 'ETH' } };

function current() {
    return useChatPageContextStore.getState().context;
}

afterEach(() => {
    useChatPageContextStore.setState({ context: null, entries: [] });
});

describe('useChatPageContextStore', () => {
    test('holds the registered entity until it unregisters', () => {
        const unregister = useChatPageContextStore.getState().register({ kind: 'post', getTool: () => postTool });

        expect(current()?.kind).toBe('post');
        expect(current()?.getTool?.()).toEqual(postTool);

        unregister();
        expect(current()).toBeNull();
    });

    test('keeps the next page when the previous page unmounts after it mounted', () => {
        const { register } = useChatPageContextStore.getState();
        const unregisterPost = register({ kind: 'post', getTool: () => postTool });
        const unregisterToken = register({ kind: 'token', getTool: () => tokenTool });

        unregisterPost();
        expect(current()?.kind).toBe('token');

        unregisterToken();
        expect(current()).toBeNull();
    });

    test('falls back to the remaining registration when the newer one leaves first', () => {
        const { register } = useChatPageContextStore.getState();
        register({ kind: 'post', getTool: () => postTool });
        const unregisterToken = register({ kind: 'token', getTool: () => tokenTool });

        unregisterToken();
        expect(current()?.kind).toBe('post');
    });

    test('ignores a repeated unregister', () => {
        const { register } = useChatPageContextStore.getState();
        const context = { kind: 'post' as const, getTool: () => postTool };
        const first = register(context);
        register(context);

        first();
        first();
        expect(current()?.kind).toBe('post');
        expect(useChatPageContextStore.getState().entries).toHaveLength(1);
    });
});
