/// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { aiQuota } = vi.hoisted(() => ({ aiQuota: { data: undefined as unknown } }));

vi.mock('#/hooks/useChatAccess.js', () => ({
    AI_QUOTA_INVALIDATE_EVENT: 'firefly-ai-quota-invalidate',
    useAiQuota: () => aiQuota,
}));

import { useChatFrameAiQuota } from '#/hooks/useChatFrameAiQuota.js';

function createFrameRef() {
    const postMessage = vi.fn();
    const frame = { contentWindow: { postMessage } } as unknown as HTMLIFrameElement;
    return { ref: { current: frame }, postMessage };
}

afterEach(() => {
    cleanup();
    aiQuota.data = undefined;
});

describe('useChatFrameAiQuota', () => {
    test('posts nothing until the quota is known', () => {
        const { ref, postMessage } = createFrameRef();
        const { result } = renderHook(() => useChatFrameAiQuota(ref));

        result.current.postAiQuota();

        expect(postMessage).not.toHaveBeenCalled();
    });

    test('mirrors the usage into the frame, and again when it changes', () => {
        const { ref, postMessage } = createFrameRef();
        aiQuota.data = { totalCredits: '100', remainingCredits: '50', usedCredits: '50' };
        const { rerender } = renderHook(() => useChatFrameAiQuota(ref));

        expect(postMessage).toHaveBeenLastCalledWith(
            { source: 'firefly-web', type: 'ai-quota', limitReached: false, usedPercent: 50 },
            window.location.origin,
        );

        aiQuota.data = { totalCredits: '100', remainingCredits: '0', usedCredits: '100' };
        rerender();

        expect(postMessage).toHaveBeenLastCalledWith(
            { source: 'firefly-web', type: 'ai-quota', limitReached: true, usedPercent: 100 },
            window.location.origin,
        );
    });

    test('forwards a host-side force refresh to the frame', () => {
        const { ref, postMessage } = createFrameRef();
        const { unmount } = renderHook(() => useChatFrameAiQuota(ref));

        act(() => {
            window.dispatchEvent(new Event('firefly-ai-quota-invalidate'));
        });
        expect(postMessage).toHaveBeenCalledWith(
            { source: 'firefly-web', type: 'ai-quota-invalidate' },
            window.location.origin,
        );

        unmount();
        postMessage.mockClear();
        window.dispatchEvent(new Event('firefly-ai-quota-invalidate'));
        expect(postMessage).not.toHaveBeenCalled();
    });

    test('keeps its posters stable across renders', () => {
        const { ref } = createFrameRef();
        const { result, rerender } = renderHook(() => useChatFrameAiQuota(ref));
        const first = result.current;

        rerender();

        expect(result.current.postAiQuota).toBe(first.postAiQuota);
        expect(result.current.postAiQuotaInvalidate).toBe(first.postAiQuotaInvalidate);
    });
});
