/// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { CHAT_HANDOFF_COVER_TIMEOUT_MS, useChatHandoffCover } from '#/hooks/useChatHandoffCover.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';

const handoff = { tool: { name: '@firefly/social-post', payload: { id: '1' } }, prompt: 'Hi', autoSend: true };

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    useChatHandoffStore.setState({ handoff: null });
});

describe('useChatHandoffCover', () => {
    test('leaves a frame without a handoff uncovered', () => {
        const { result } = renderHook(() => useChatHandoffCover('a'));
        expect(result.current.isCovered).toBe(false);
    });

    test('covers the frame through the handoff until it is released', () => {
        useChatHandoffStore.getState().set(handoff);
        const { result } = renderHook(() => useChatHandoffCover('a'));
        expect(result.current.isCovered).toBe(true);

        // Taking the handoff does not reveal the blank chat yet.
        act(() => void useChatHandoffStore.getState().take());
        expect(result.current.isCovered).toBe(true);

        act(() => result.current.release());
        expect(result.current.isCovered).toBe(false);
    });

    test('moves the cover to the frame remounted for a later handoff', () => {
        const { result, rerender } = renderHook(({ key }) => useChatHandoffCover(key), {
            initialProps: { key: 'a' },
        });
        act(() => useChatHandoffStore.getState().set(handoff));
        rerender({ key: 'b' });
        expect(result.current.isCovered).toBe(true);
    });

    test('gives up after the timeout', () => {
        vi.useFakeTimers();
        useChatHandoffStore.getState().set(handoff);
        const { result } = renderHook(() => useChatHandoffCover('a'));
        act(() => void useChatHandoffStore.getState().take());

        act(() => vi.advanceTimersByTime(CHAT_HANDOFF_COVER_TIMEOUT_MS));
        expect(result.current.isCovered).toBe(false);
    });
});
