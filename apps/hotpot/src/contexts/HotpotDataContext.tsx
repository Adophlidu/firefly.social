'use client';

import { useFireflyAccessToken } from '@dimensiondev/auth/react';
import { createContext, type PropsWithChildren, use, useCallback, useEffect, useMemo, useState } from 'react';

import {
    claimTask,
    getActivity,
    getMe,
    getTasks,
    getWinners,
    type HotpotActivity,
    HotpotApiError,
    type HotpotMe,
    type HotpotTask,
    type HotpotWinner,
    register as registerActivity,
    type TaskName,
} from '#/lib/api.js';
import { fireflyAuthClient } from '#/lib/auth.js';
import { requestLogin } from '#/lib/login.js';

interface HotpotDataValue {
    activity: HotpotActivity | null;
    me: HotpotMe | null;
    tasks: HotpotTask[];
    winners: HotpotWinner[];
    isLoggedIn: boolean;
    loading: boolean;
    actionPending: boolean;
    lastError: string | null;
    clearError: () => void;
    requireLogin: () => boolean;
    refresh: (options?: { silent?: boolean }) => Promise<void>;
    register: () => Promise<boolean>;
    claim: (taskName: TaskName) => Promise<boolean>;
}

const HotpotDataContext = createContext<HotpotDataValue | null>(null);

export function useHotpotData(): HotpotDataValue {
    const context = use(HotpotDataContext);
    if (!context) throw new Error('useHotpotData must be used within HotpotDataProvider');
    return context;
}

function errorMessage(error: unknown): string {
    if (error instanceof HotpotApiError) return error.messages[0] ?? error.message;
    if (error instanceof Error) return error.message;
    return 'Something went wrong';
}

export function HotpotDataProvider({ children }: PropsWithChildren) {
    const accessToken = useFireflyAccessToken(fireflyAuthClient);
    const isLoggedIn = Boolean(accessToken);

    const [activity, setActivity] = useState<HotpotActivity | null>(null);
    const [me, setMe] = useState<HotpotMe | null>(null);
    const [tasks, setTasks] = useState<HotpotTask[]>([]);
    const [winners, setWinners] = useState<HotpotWinner[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionPending, setActionPending] = useState(false);
    const [lastError, setLastError] = useState<string | null>(null);

    const clearError = useCallback(() => setLastError(null), []);

    const requireLogin = useCallback(() => {
        if (isLoggedIn) return true;
        requestLogin();
        return false;
    }, [isLoggedIn]);

    const refresh = useCallback(async (options?: { silent?: boolean }) => {
        if (!options?.silent) {
            setLoading(true);
            setLastError(null);
        }

        try {
            const [nextActivity, nextWinners] = await Promise.all([getActivity(), getWinners()]);
            setActivity(nextActivity);
            setWinners(nextWinners);

            const token = await fireflyAuthClient.getAccessToken();
            if (!token) {
                setMe(null);
                setTasks([]);
                return;
            }

            const [nextMe, nextTasks] = await Promise.all([getMe(), getTasks()]);
            setMe(nextMe);
            setTasks(nextTasks.tasks);
        } catch (error) {
            // 401 on /me or /task means signed-out or expired — keep public data.
            if (error instanceof HotpotApiError && error.code === 401) {
                setMe(null);
                setTasks([]);
            } else if (!options?.silent) {
                setLastError(errorMessage(error));
            }
        } finally {
            if (!options?.silent) setLoading(false);
        }
    }, []);

    useEffect(() => {
        void refresh();
    }, [refresh, accessToken]);

    // Follow verification is backend-side — re-pull /task when the user returns from X.
    useEffect(() => {
        if (!isLoggedIn) return;
        const onVisible = () => {
            if (document.visibilityState === 'visible') void refresh({ silent: true });
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, [isLoggedIn, refresh]);

    const register = useCallback(async () => {
        if (!requireLogin()) return false;
        setActionPending(true);
        setLastError(null);

        try {
            await registerActivity();
            const nextMe = await getMe();
            setMe(nextMe);
            return true;
        } catch (error) {
            // Already registered — treat as success and refresh.
            if (error instanceof HotpotApiError && error.code === 2642) {
                const nextMe = await getMe();
                setMe(nextMe);
                return true;
            }
            setLastError(errorMessage(error));
            return false;
        } finally {
            setActionPending(false);
        }
    }, [requireLogin]);

    const claim = useCallback(
        async (taskName: TaskName) => {
            if (!requireLogin()) return false;
            setActionPending(true);
            setLastError(null);

            try {
                await claimTask(taskName);
                const [nextMe, nextTasks] = await Promise.all([getMe(), getTasks()]);
                setMe(nextMe);
                setTasks(nextTasks.tasks);
                return true;
            } catch (error) {
                setLastError(errorMessage(error));
                return false;
            } finally {
                setActionPending(false);
            }
        },
        [requireLogin],
    );

    const value = useMemo<HotpotDataValue>(
        () => ({
            activity,
            me,
            tasks,
            winners,
            isLoggedIn,
            loading,
            actionPending,
            lastError,
            clearError,
            requireLogin,
            refresh,
            register,
            claim,
        }),
        [
            activity,
            me,
            tasks,
            winners,
            isLoggedIn,
            loading,
            actionPending,
            lastError,
            clearError,
            requireLogin,
            refresh,
            register,
            claim,
        ],
    );

    return <HotpotDataContext value={value}>{children}</HotpotDataContext>;
}
