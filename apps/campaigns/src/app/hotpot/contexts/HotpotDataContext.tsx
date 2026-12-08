'use client';

import { useFireflyAccessToken } from '@dimensiondev/auth/react';
import { createContext, type PropsWithChildren, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
    claimTask,
    getAccountConnections,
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
} from '#/app/hotpot/lib/api.js';
import { fireflyAuthClient } from '#/app/hotpot/lib/auth.js';
import {
    hasBridgeHost,
    isTwitterLoggedIn,
    requestLogin,
    requestTwitterLogin,
    waitForEmbeddedTwitterLogin,
} from '#/app/hotpot/lib/login.js';

const TASK_ORDER: TaskName[] = ['share_event', 'follow_users'];

interface HotpotDataValue {
    activity: HotpotActivity | null;
    me: HotpotMe | null;
    tasks: HotpotTask[];
    winners: HotpotWinner[];
    isLoggedIn: boolean;
    hasTwitter: boolean;
    isActivityEnded: boolean;
    loading: boolean;
    actionPending: boolean;
    voucherDialogOpen: boolean;
    setVoucherDialogOpen: (open: boolean) => void;
    requireLogin: () => boolean;
    /** Resolves `false` only when the host reports the X sign-in failed; `null` when it reports nothing. */
    signInTwitter: () => Promise<boolean | null>;
    refresh: (options?: { silent?: boolean }) => Promise<void>;
    register: () => Promise<boolean>;
    claim: (taskName: TaskName) => Promise<boolean>;
    claimAllClientReady: (opened: Partial<Record<TaskName, boolean>>) => Promise<boolean>;
}

const HotpotDataContext = createContext<HotpotDataValue | null>(null);

export function useHotpotData(): HotpotDataValue {
    const context = use(HotpotDataContext);
    if (!context) throw new Error('useHotpotData must be used within HotpotDataProvider');
    return context;
}

export function HotpotDataProvider({ children }: PropsWithChildren) {
    // The Firefly app host may not answer the first read (iOS drops bridge calls made before the
    // webview has loaded), so keep asking until a token shows up.
    const accessToken = useFireflyAccessToken(fireflyAuthClient, { pollWhileSignedOut: true });
    const isLoggedIn = Boolean(accessToken);

    const [activity, setActivity] = useState<HotpotActivity | null>(null);
    const [me, setMe] = useState<HotpotMe | null>(null);
    const [tasks, setTasks] = useState<HotpotTask[]>([]);
    const [winners, setWinners] = useState<HotpotWinner[]>([]);
    const [hasTwitter, setHasTwitter] = useState(false);
    const [loading, setLoading] = useState(true);
    const [actionPending, setActionPending] = useState(false);
    const [voucherDialogOpen, setVoucherDialogOpen] = useState(false);
    const autoVerifiedRef = useRef(false);

    const isActivityEnded = activity?.status === 'ended' || me?.status === 'ended';

    const requireLogin = useCallback(() => {
        if (isLoggedIn) return true;
        void requestLogin();
        return false;
    }, [isLoggedIn]);

    const refresh = useCallback(async (options?: { silent?: boolean }) => {
        if (!options?.silent) setLoading(true);

        try {
            const [nextActivity, nextWinners] = await Promise.all([getActivity(), getWinners()]);
            setActivity(nextActivity);
            setWinners(nextWinners);

            const token = await fireflyAuthClient.getAccessToken();
            if (!token) {
                setMe(null);
                setTasks([]);
                setHasTwitter(false);
                return;
            }

            const [nextMe, nextTasks, connections, hostTwitterLoggedIn] = await Promise.all([
                getMe(),
                getTasks(),
                getAccountConnections().catch(() => null),
                isTwitterLoggedIn(),
            ]);
            setMe(nextMe);
            setTasks(nextTasks.tasks);
            // Follow is verified against the account's bound X, but done with the host's X session
            // (the app's, or the web host's when embedded): both must be present. `null` (no host /
            // unknown) doesn't gate.
            console.info('[hotpot-probe] refresh', {
                boundXAccounts: connections?.twitter?.connected?.length ?? null,
                hostTwitterLoggedIn,
                hasTwitter: Boolean(connections?.twitter?.connected?.length) && hostTwitterLoggedIn !== false,
            });
            setHasTwitter(Boolean(connections?.twitter?.connected?.length) && hostTwitterLoggedIn !== false);
        } catch (error) {
            // 401 on /me or /task means signed-out or expired — keep public data.
            if (error instanceof HotpotApiError && error.code === 401) {
                setMe(null);
                setTasks([]);
                setHasTwitter(false);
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

    const signInTwitter = useCallback(async () => {
        const result = await requestTwitterLogin();
        // In the app the sign-in finishes in place, so pull the new X binding right away.
        if (result) await refresh({ silent: true });
        // The web host's login modal reports nothing, so pick the new X session up when it appears.
        else if (result === null && hasBridgeHost()) {
            void waitForEmbeddedTwitterLogin().then((loggedIn) => {
                if (loggedIn) void refresh({ silent: true });
            });
        }
        return result;
    }, [refresh]);

    const register = useCallback(async () => {
        if (!requireLogin()) return false;
        setActionPending(true);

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
            return false;
        } finally {
            setActionPending(false);
        }
    }, [requireLogin]);

    const claim = useCallback(
        async (taskName: TaskName) => {
            if (!requireLogin()) return false;
            setActionPending(true);

            try {
                await claimTask(taskName);
                const [nextMe, nextTasks] = await Promise.all([getMe(), getTasks()]);
                setMe(nextMe);
                setTasks(nextTasks.tasks);
                return true;
            } catch {
                return false;
            } finally {
                setActionPending(false);
            }
        },
        [requireLogin],
    );

    const claimAllClientReady = useCallback(
        async (opened: Partial<Record<TaskName, boolean>>) => {
            if (!requireLogin()) return false;
            setActionPending(true);

            try {
                const currentTasks = (await getTasks()).tasks;
                for (const taskName of TASK_ORDER) {
                    const task = currentTasks.find((item) => item.taskName === taskName);
                    if (!task || task.status === 'claimed') continue;
                    if (taskName === 'follow_users') {
                        if (task.status !== 'completed') continue;
                    } else if (!opened[taskName] && task.status !== 'completed') {
                        continue;
                    }
                    await claimTask(taskName);
                }

                const [nextMe, nextTasks] = await Promise.all([getMe(), getTasks()]);
                setMe(nextMe);
                setTasks(nextTasks.tasks);
                return true;
            } catch {
                return false;
            } finally {
                setActionPending(false);
            }
        },
        [requireLogin],
    );

    // FW-8193: entering the page with all tasks done should auto-advance into the draw pool (Step 3).
    useEffect(() => {
        if (!isLoggedIn || isActivityEnded || actionPending || autoVerifiedRef.current) return;
        if (!me?.registered) return;
        if (me.status === 'eligible' || me.status === 'won') {
            autoVerifiedRef.current = true;
            return;
        }

        const claimed = me.claimed_task_count ?? 0;
        const total = me.total_task_count ?? TASK_ORDER.length;
        if (claimed < total || total <= 0) return;

        autoVerifiedRef.current = true;
        void refresh({ silent: true });
    }, [actionPending, isActivityEnded, isLoggedIn, me, refresh]);

    const value = useMemo<HotpotDataValue>(
        () => ({
            activity,
            me,
            tasks,
            winners,
            isLoggedIn,
            hasTwitter,
            isActivityEnded,
            loading,
            actionPending,
            voucherDialogOpen,
            setVoucherDialogOpen,
            requireLogin,
            signInTwitter,
            refresh,
            register,
            claim,
            claimAllClientReady,
        }),
        [
            activity,
            me,
            tasks,
            winners,
            isLoggedIn,
            hasTwitter,
            isActivityEnded,
            loading,
            actionPending,
            voucherDialogOpen,
            requireLogin,
            signInTwitter,
            refresh,
            register,
            claim,
            claimAllClientReady,
        ],
    );

    return <HotpotDataContext value={value}>{children}</HotpotDataContext>;
}
