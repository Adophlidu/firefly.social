/// @vitest-environment jsdom

import type { AiQuota } from '@dimensiondev/ai-quota/types';
import type { AiQuotaClientSnapshot } from '@dimensiondev/ai-quota/client';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { envState, sessionState, quotaClient, idleTasks } = vi.hoisted(() => {
    const listeners = new Set<() => void>();
    const empty = {
        quota: null,
        redemptions: null,
        error: null,
        isLoading: false,
        quotaUpdatedAt: null,
        redemptionsUpdatedAt: null,
    };
    const quotaClient = {
        snapshot: empty as AiQuotaClientSnapshot,
        empty,
        getQuota: vi.fn(() => Promise.resolve({})),
        subscribe: (listener: () => void) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        getSnapshot: () => quotaClient.snapshot,
        publish(next: Partial<AiQuotaClientSnapshot>) {
            quotaClient.snapshot = { ...quotaClient.snapshot, ...next };
            for (const listener of listeners) listener();
        },
    };
    return {
        envState: { NEXT_PUBLIC_CHAT: 'enabled' },
        sessionState: { hydrated: true, isLogin: true, uid: 'uid-1' as string | undefined },
        quotaClient,
        idleTasks: [] as Array<() => void>,
    };
});

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: envState } }));
vi.mock('#/hooks/usePersistHydrated.js', () => ({ usePersistHydrated: () => sessionState.hydrated }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => sessionState.isLogin }));
vi.mock('#/hooks/useCurrentFireflyAccountUID.js', () => ({ useCurrentFireflyAccountUID: () => sessionState.uid }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({ useFireflyProfileStore: {} }));
vi.mock('#/providers/firefly/agent/aiQuotaClient.js', () => ({
    aiQuotaClient: {
        subscribe: quotaClient.subscribe,
        getSnapshot: quotaClient.getSnapshot,
        getQuota: quotaClient.getQuota,
    },
}));
vi.mock('#/helpers/runWhenIdle.js', () => ({
    runWhenIdle: (task: () => void) => {
        idleTasks.push(task);
        return () => {
            const index = idleTasks.indexOf(task);
            if (index !== -1) idleTasks.splice(index, 1);
        };
    },
}));

import { readChatLauncherAccess, writeChatLauncherAccess } from '#/helpers/chatLauncherAccessStorage.js';
import { useChatLauncherAccess } from '#/hooks/useChatLauncherAccess.js';

function quota(totalCredits: string): AiQuota {
    return { totalCredits, remainingCredits: totalCredits } as AiQuota;
}

let clock = 1000;
function publishQuota(totalCredits: string) {
    clock += 1000;
    act(() => quotaClient.publish({ quota: quota(totalCredits), quotaUpdatedAt: clock }));
}

function runIdle() {
    act(() => {
        for (const task of idleTasks.splice(0)) task();
    });
}

beforeEach(() => {
    envState.NEXT_PUBLIC_CHAT = 'enabled';
    sessionState.hydrated = true;
    sessionState.isLogin = true;
    sessionState.uid = 'uid-1';
    quotaClient.snapshot = quotaClient.empty;
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    idleTasks.length = 0;
    window.localStorage.clear();
});

describe('useChatLauncherAccess', () => {
    test('shows right away from a remembered true, with no request before idle', () => {
        writeChatLauncherAccess('uid-1', true);

        const { result } = renderHook(() => useChatLauncherAccess());

        expect(result.current).toBe(true);
        expect(quotaClient.getQuota).not.toHaveBeenCalled();

        runIdle();
        expect(quotaClient.getQuota).toHaveBeenCalledOnce();
        expect(quotaClient.getQuota).toHaveBeenCalledWith({ force: false });
    });

    test('waits for the persisted profile store before reading the remembered value', () => {
        writeChatLauncherAccess('uid-1', true);
        sessionState.hydrated = false;

        const { result, rerender } = renderHook(() => useChatLauncherAccess());
        expect(result.current).toBe(false);
        expect(idleTasks).toHaveLength(0);

        sessionState.hydrated = true;
        rerender();
        expect(result.current).toBe(true);
    });

    test('with nothing remembered, shows nothing until the quota grants access', () => {
        const { result } = renderHook(() => useChatLauncherAccess());
        expect(result.current).toBe(false);

        runIdle();
        expect(result.current).toBe(false);

        publishQuota('100');
        expect(result.current).toBe(true);
        expect(readChatLauncherAccess('uid-1')).toBe(true);
    });

    test('with a remembered false, shows nothing until the quota grants access', () => {
        writeChatLauncherAccess('uid-1', false);
        const { result } = renderHook(() => useChatLauncherAccess());
        expect(result.current).toBe(false);

        publishQuota('0');
        expect(result.current).toBe(false);

        publishQuota('5');
        expect(result.current).toBe(true);
        expect(readChatLauncherAccess('uid-1')).toBe(true);
    });

    test('hides when the fresh quota contradicts a remembered true, and remembers that', () => {
        writeChatLauncherAccess('uid-1', true);
        const { result } = renderHook(() => useChatLauncherAccess());
        expect(result.current).toBe(true);

        publishQuota('0');

        expect(result.current).toBe(false);
        expect(readChatLauncherAccess('uid-1')).toBe(false);
    });

    test('takes a quota snapshot already loaded by another part of the page', () => {
        quotaClient.snapshot = { ...quotaClient.empty, quota: quota('10'), quotaUpdatedAt: 500 };

        const { result } = renderHook(() => useChatLauncherAccess());

        expect(result.current).toBe(true);
    });

    test("does not let another account inherit the previous account's value or quota", () => {
        writeChatLauncherAccess('uid-1', true);
        const { result, rerender } = renderHook(() => useChatLauncherAccess());
        publishQuota('100');
        expect(result.current).toBe(true);
        runIdle();
        quotaClient.getQuota.mockClear();

        sessionState.uid = 'uid-2';
        rerender();

        // uid-1's quota is still in the client, and nothing is remembered for uid-2.
        expect(result.current).toBe(false);
        expect(readChatLauncherAccess('uid-1')).toBe(true);

        // The leftover quota is not uid-2's, so the idle refresh skips the TTL.
        runIdle();
        expect(quotaClient.getQuota).toHaveBeenCalledWith({ force: true });

        publishQuota('0');
        expect(result.current).toBe(false);
        expect(readChatLauncherAccess('uid-2')).toBe(false);
    });

    test('an account switched to shows its own remembered value, until its own quota lands', () => {
        // Remembered from an earlier visit; uid-1's quota never loaded on this page.
        writeChatLauncherAccess('uid-2', true);
        const { result, rerender } = renderHook(() => useChatLauncherAccess());
        expect(result.current).toBe(false);

        sessionState.uid = 'uid-2';
        rerender();
        expect(result.current).toBe(true);

        publishQuota('0');
        expect(result.current).toBe(false);
    });

    test('is false and fetches nothing while signed out', () => {
        writeChatLauncherAccess('uid-1', true);
        sessionState.isLogin = false;
        quotaClient.snapshot = { ...quotaClient.empty, quota: quota('10'), quotaUpdatedAt: 500 };

        const { result } = renderHook(() => useChatLauncherAccess());
        runIdle();

        expect(result.current).toBe(false);
        expect(quotaClient.getQuota).not.toHaveBeenCalled();
    });

    test('turns false on sign-out even while the old quota still grants access', () => {
        const { result, rerender } = renderHook(() => useChatLauncherAccess());
        publishQuota('10');
        expect(result.current).toBe(true);

        sessionState.isLogin = false;
        sessionState.uid = undefined;
        rerender();

        expect(result.current).toBe(false);
    });

    test('is false and fetches nothing while chat is disabled', () => {
        envState.NEXT_PUBLIC_CHAT = 'disabled';
        writeChatLauncherAccess('uid-1', true);

        const { result } = renderHook(() => useChatLauncherAccess());
        runIdle();

        expect(result.current).toBe(false);
        expect(quotaClient.getQuota).not.toHaveBeenCalled();
        expect(idleTasks).toHaveLength(0);
    });

    test('cancels the idle refresh on unmount', () => {
        const { unmount } = renderHook(() => useChatLauncherAccess());
        expect(idleTasks).toHaveLength(1);

        unmount();

        expect(idleTasks).toHaveLength(0);
    });

    test('hides and forgets the remembered value when the refresh fails', async () => {
        writeChatLauncherAccess('uid-1', true);
        quotaClient.getQuota.mockImplementationOnce(() => Promise.reject(new Error('offline')));
        const { result } = renderHook(() => useChatLauncherAccess());
        expect(result.current).toBe(true);

        runIdle();
        await act(async () => {
            quotaClient.publish({ error: new Error('offline') });
        });

        expect(result.current).toBe(false);
        expect(readChatLauncherAccess('uid-1')).toBeUndefined();
    });

    test('hides right away when the quota client already holds an error for this account', () => {
        writeChatLauncherAccess('uid-1', true);
        quotaClient.snapshot = { ...quotaClient.empty, error: new Error('offline') };

        const { result } = renderHook(() => useChatLauncherAccess());

        expect(result.current).toBe(false);
        expect(readChatLauncherAccess('uid-1')).toBeUndefined();
    });

    test('recovers after a failed check once a fresh quota grants access', async () => {
        writeChatLauncherAccess('uid-1', true);
        quotaClient.getQuota.mockImplementationOnce(() => Promise.reject(new Error('offline')));
        const { result } = renderHook(() => useChatLauncherAccess());

        runIdle();
        await act(async () => {
            quotaClient.publish({ error: new Error('offline') });
        });
        expect(result.current).toBe(false);

        act(() => {
            clock += 1000;
            quotaClient.publish({ quota: quota('10'), quotaUpdatedAt: clock, error: null });
        });

        expect(result.current).toBe(true);
        expect(readChatLauncherAccess('uid-1')).toBe(true);
    });

    test("does not let another account inherit a previous account's error and forces a refresh", async () => {
        writeChatLauncherAccess('uid-2', true);
        quotaClient.getQuota.mockImplementationOnce(() => Promise.reject(new Error('offline')));
        const { result, rerender } = renderHook(() => useChatLauncherAccess());

        runIdle();
        await act(async () => {
            quotaClient.publish({ error: new Error('offline') });
        });
        expect(result.current).toBe(false);
        quotaClient.getQuota.mockClear();

        sessionState.uid = 'uid-2';
        rerender();
        expect(result.current).toBe(true);

        runIdle();
        expect(quotaClient.getQuota).toHaveBeenCalledWith({ force: true });
    });
});
