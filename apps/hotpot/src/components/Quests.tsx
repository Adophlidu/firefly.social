'use client';

import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { Fragment, memo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import { useHotpotData } from '#/contexts/HotpotDataContext.js';
import type { FollowCondition, HotpotTask, ShareCondition, SubmitCondition, TaskName } from '#/lib/api.js';
import {
    type ComposeMention,
    hasBridgeHost,
    requestCompose,
    requestFollowTwitter,
    requestRepostTwitter,
} from '#/lib/login.js';

// Real X handles: a bare `@Firefly` / `@Orb` links to unrelated accounts on X.
const SHARE_COMPOSE_TEXT =
    "Fueling my #TOKEN2049 week with 🍲🔥hotpot giveaway from @thefireflyapp & @orb_club. Who's pulling up for hotpot? 👇";

/** Numeric X ids for the mentioned accounts; Orb's id comes from the follow task's `profileId`. */
const FIREFLY_X_PROFILE_ID = '1583361564479889408';
const ORB_X_HANDLE = 'orb_club';

/**
 * Temporary test giveaway status until backend replaces `REPLACE_GIVEAWAY_TWEET_ID`.
 * https://x.com/Richard66462488/status/2080107282986406354
 */
const TEST_GIVEAWAY_TWEET_ID = '2080107282986406354';

/** Landing-page follow targets (used when task config has no pending handle yet). */
const LANDING_FOLLOW_HANDLES = ['masknetwork', 'thefireflyapp', 'LC', 'orb_club'] as const;

function fireflyTwitterProfileUrl(handle: string) {
    const cleaned = handle.replace(/^@/, '');
    // apps/web resolveProfileUrl maps Source.Twitter → SourceInURL.X (`x`).
    return `${SITE_URL_OFFICIAL}/profile/x/${encodeURIComponent(cleaned)}`;
}

function FollowHandlesDescription({ task }: { task: HotpotTask | undefined }) {
    const conditions = (task?.config?.conditions ?? []).filter(
        (item): item is FollowCondition =>
            typeof item === 'object' && item !== null && (item as FollowCondition).type === 'follow_users',
    );
    const handles =
        conditions.length > 0 ? conditions.map((item) => item.handle.replace(/^@/, '')) : [...LANDING_FOLLOW_HANDLES];

    const handlesNode = (
        <>
            {handles.map((handle, index) => (
                <Fragment key={handle}>
                    {index > 0 ? (index === handles.length - 1 ? ' & ' : ', ') : null}
                    <a
                        className="text-brand-deepred font-semibold hover:brightness-110"
                        href={fireflyTwitterProfileUrl(handle)}
                        rel="noopener noreferrer"
                        target="_blank"
                    >
                        @{handle}
                    </a>
                </Fragment>
            ))}
        </>
    );

    return (
        <p className="text-xs font-medium text-gray-600">
            <Trans>Follow {handlesNode} on X.</Trans>
        </p>
    );
}

function XIcon() {
    return (
        <svg fill="none" height="17" viewBox="0 0 17 17" width="17">
            <path
                d="M12.9 1.6h2.4L10.1 7.3l6.1 8.1h-4.8l-3.8-5-4.3 5H.9l5.6-6.2L.6 1.6h4.9l3.4 4.6L12.9 1.6Zm-.8 12.1h1.3L4.9 3h-1.4l8.6 10.7Z"
                fill="white"
            />
        </svg>
    );
}

function SunIcon() {
    return (
        <svg
            fill="none"
            height="17"
            viewBox="0 0 17 17"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.4"
        >
            <circle cx="8.3" cy="8.9" r="3.3" />
            <path d="M8.3 1.4v1.7M8.3 13.9v1.6M3.4 3.4l1.2 1.2M12.2 12.2l1.2 1.2M1.4 8.3h1.7M13.9 8.3h1.6M4.6 12.2l-1.2 1.2M13.4 3.4l-1.2 1.2" />
        </svg>
    );
}

function ChatIcon() {
    return (
        <svg
            fill="none"
            height="17"
            viewBox="-1 0 19 19"
            width="17"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.4"
        >
            <path d="M6.3 16.2c3.3 1.7 7.3.7 9.5-2.3s1.4-7.1-1.2-9.7-8.1-3-11.1-.8S.4 9.7 2.1 13l-1.7 4.9 5.9-1.7Z" />
            <path d="M8.3 5.5v3.4M8.3 11.1h.008" />
        </svg>
    );
}

const TASK_META: Record<
    TaskName,
    {
        title: ReactNode;
        badge: ReactNode;
        badgeClass: string;
        description: ReactNode | null;
        icon: ReactNode;
        iconClass: string;
        buttonClass: string;
    }
> = {
    share_event: {
        title: <Trans>Share This Giveaway</Trans>,
        badge: <Trans>Social</Trans>,
        badgeClass: 'bg-red-100 text-red-700',
        description: (
            <Trans>Quote our X giveaway post, mention Firefly &amp; Orb, and cross-post to 2+ social platforms.</Trans>
        ),
        icon: <XIcon />,
        iconClass: 'bg-black',
        buttonClass: 'bg-[#e24c4c]',
    },
    follow_users: {
        title: <Trans>Follow Us</Trans>,
        badge: <Trans>Verified</Trans>,
        badgeClass: 'bg-green-100 text-green-700',
        // Rendered by FollowHandlesDescription (linked handles + checkmarks).
        description: null,
        icon: <SunIcon />,
        iconClass: 'bg-brand-purple',
        buttonClass: 'bg-[#16af4f]',
    },
    submit_entry: {
        title: <Trans>Repost This Giveaway</Trans>,
        badge: <Trans>Community</Trans>,
        badgeClass: 'bg-amber-100 text-amber-800',
        description: <Trans>Repost the X giveaway post to complete your entry.</Trans>,
        icon: <ChatIcon />,
        iconClass: 'bg-brand-orange',
        buttonClass: 'bg-[#e57f40]',
    },
};

const TASK_ORDER: TaskName[] = ['share_event', 'follow_users', 'submit_entry'];

function findTask(tasks: HotpotTask[], name: TaskName) {
    return tasks.find((task) => task.taskName === name);
}

function resolveGiveawayTweetId(tweetId: string | undefined) {
    if (!tweetId || tweetId.startsWith('REPLACE_')) return TEST_GIVEAWAY_TWEET_ID;
    return tweetId;
}

function tweetPermalink(tweetId: string) {
    return `https://x.com/i/status/${tweetId}`;
}

function buildShareMentions(followTask: HotpotTask | undefined): ComposeMention[] {
    const orbCondition = (followTask?.config?.conditions ?? []).find(
        (item): item is FollowCondition =>
            (item as FollowCondition).type === 'follow_users' &&
            (item as FollowCondition).handle?.replace(/^@/, '').toLowerCase() === ORB_X_HANDLE,
    );
    const mentions: ComposeMention[] = [{ handle: 'thefireflyapp', profileId: FIREFLY_X_PROFILE_ID }];
    // Skip Orb when its id is unknown; the handle in the text still mentions it on X.
    if (orbCondition?.profileId) mentions.push({ handle: ORB_X_HANDLE, profileId: orbCondition.profileId });
    return mentions;
}

async function openShare(task: HotpotTask | undefined, followTask: HotpotTask | undefined) {
    const condition = task?.config?.conditions?.[0] as ShareCondition | undefined;
    const tweetId = resolveGiveawayTweetId(condition?.tweet_id);
    const permalink = tweetPermalink(tweetId);
    const text = `${SHARE_COMPOSE_TEXT}\n${permalink}`;
    const fallback = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(permalink)}`;
    return requestCompose(text, fallback, { type: 'quote', tweetId, mentions: buildShareMentions(followTask) });
}

async function openFollow(task: HotpotTask | undefined) {
    const conditions = (task?.config?.conditions ?? []) as FollowCondition[];
    const pending = conditions.find((item) => item.type === 'follow_users' && item.status !== 'completed');
    const target = pending ?? conditions[0];
    return requestFollowTwitter(target?.handle ?? LANDING_FOLLOW_HANDLES[0], target?.profileId);
}

function QuestRow({
    taskName,
    task,
    followTask,
    disabled,
    needsTwitter,
    onSignInTwitter,
    onStart,
    onComplete,
}: {
    taskName: TaskName;
    task: HotpotTask | undefined;
    followTask: HotpotTask | undefined;
    disabled: boolean;
    needsTwitter: boolean;
    onSignInTwitter: () => Promise<boolean | null>;
    onStart: () => Promise<boolean>;
    onComplete: () => Promise<boolean>;
}) {
    const isRunningRef = useRef(false);
    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<ReactNode>(null);
    const meta = TASK_META[taskName];
    const status = task?.status ?? null;
    const isClaimed = status === 'claimed';

    let label: ReactNode = <Trans>Complete it →</Trans>;
    let buttonClass = meta.buttonClass;
    let textClass = 'text-white';

    if (needsTwitter && !isClaimed) {
        label = <Trans>Sign in to X →</Trans>;
        buttonClass = 'bg-black';
        textClass = 'text-white';
    } else if (isClaimed) {
        label = <Trans>COMPLETED</Trans>;
        buttonClass = 'bg-[#bbf7d0]';
        textClass = 'text-brand-border';
    } else if (taskName === 'follow_users' && status === 'in_progress') {
        label = <Trans>Continue →</Trans>;
    }

    const handleClick = async () => {
        if (isClaimed || disabled || isRunningRef.current) return;

        isRunningRef.current = true;
        setIsPending(true);
        setError(null);

        try {
            if (needsTwitter) {
                // `null` = the host owns the flow and reports nothing back; only `false` is a failure.
                if ((await onSignInTwitter()) === false) setError(<Trans>Sign in to X and try again.</Trans>);
                return;
            }

            if (!(await onStart())) return;

            let tweetId: string | undefined;
            if (taskName === 'submit_entry') {
                const condition = task?.config?.conditions?.find((item) => item.type === 'submit_entry') as
                    | SubmitCondition
                    | undefined;
                tweetId = condition?.tweet_id;
                if (typeof tweetId !== 'string' || !/^[1-9]\d{0,19}$/.test(tweetId)) {
                    setError(<Trans>The giveaway post is not available yet. Please try again later.</Trans>);
                    return;
                }
                if (!hasBridgeHost()) {
                    setError(<Trans>Open this activity in Firefly to repost and complete this task.</Trans>);
                    return;
                }
            }

            const ok = tweetId
                ? await requestRepostTwitter(tweetId)
                : taskName === 'share_event'
                  ? await openShare(task, followTask)
                  : await openFollow(task);

            if (ok) {
                if (!(await onComplete())) {
                    setError(<Trans>Could not update task progress. Please try again.</Trans>);
                }
            } else if (taskName === 'submit_entry') {
                setError(<Trans>Sign in to X and try again.</Trans>);
            }
        } catch {
            setError(<Trans>Could not complete this task. Please try again.</Trans>);
        } finally {
            isRunningRef.current = false;
            setIsPending(false);
        }
    };

    return (
        <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-center justify-between gap-3 rounded-[13px] p-[19px] transition hover:translate-x-0.5 sm:flex-row sm:gap-4 sm:rounded-2xl sm:p-5">
            <div className="flex w-full items-center space-x-3">
                <div
                    className={classNames(
                        'border-brand-border flex size-10 flex-shrink-0 items-center justify-center rounded-[10px] border-2 sm:size-[33px] sm:rounded-xl',
                        meta.iconClass,
                    )}
                >
                    {meta.icon}
                </div>
                <div className="space-y-1">
                    <div>
                        <h4 className="font-fredoka text-brand-border inline text-sm font-bold sm:text-base">
                            {meta.title}
                        </h4>
                        <span
                            className={classNames(
                                'ml-2 inline-block rounded px-1.5 py-0.5 align-middle font-mono text-[10px] font-bold',
                                meta.badgeClass,
                            )}
                        >
                            {meta.badge}
                        </span>
                    </div>
                    {taskName === 'follow_users' ? (
                        <FollowHandlesDescription task={task} />
                    ) : (
                        <p className="text-xs font-medium text-gray-600">{meta.description}</p>
                    )}
                    {error ? (
                        <p className="text-xs font-medium text-red-700" role="alert">
                            {error}
                        </p>
                    ) : null}
                    {taskName === 'follow_users' && task?.progress ? (
                        <p className="font-mono text-[10px] font-bold text-gray-500">
                            <Trans>
                                Followed {task.progress.completedQuestCount}/{task.progress.totalQuestCount}
                            </Trans>
                        </p>
                    ) : null}
                </div>
            </div>
            <button
                className={classNames(
                    'font-bungee comic-border-thick shadow-comic-sm flex-shrink-0 rounded-[10px] px-4 py-2 text-[10px] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 sm:rounded-xl sm:text-xs',
                    buttonClass,
                    textClass,
                )}
                aria-busy={isPending}
                disabled={disabled || isClaimed || isPending}
                onClick={() => void handleClick()}
                type="button"
            >
                {label}
            </button>
        </div>
    );
}

export const Quests = memo(function Quests() {
    const {
        me,
        tasks,
        activity,
        actionPending,
        claim,
        claimAllClientReady,
        requireLogin,
        signInTwitter,
        register,
        isLoggedIn,
        hasTwitter,
        refresh,
    } = useHotpotData();
    const claimedClientRef = useRef<Partial<Record<TaskName, boolean>>>({});

    const claimedCount = me?.claimed_task_count ?? tasks.filter((task) => task.status === 'claimed').length;
    const totalCount = me?.total_task_count ?? 3;
    const progressPct = totalCount > 0 ? Math.round((claimedCount / totalCount) * 100) : 0;
    const prizeAmount = activity?.default_prize_amount ?? 50;
    const registered = Boolean(me?.registered);
    // FW-8193: Verify Now only when progress hits 3/3 claimed tasks.
    const showHeaderVerify = claimedCount >= totalCount && totalCount > 0;

    const taskByName = useMemo(() => {
        const map = {} as Partial<Record<TaskName, HotpotTask>>;
        for (const name of TASK_ORDER) {
            map[name] = findTask(tasks, name);
        }

        return map;
    }, [tasks]);

    const needsTwitter = isLoggedIn && !hasTwitter;

    const ensureReady = async () => {
        if (!requireLogin()) return false;
        if (!registered) {
            return register();
        }
        return true;
    };

    const onHeaderVerify = async () => {
        const ready = await ensureReady();
        if (!ready) return;
        await claimAllClientReady({
            share_event: true,
            follow_users: true,
            submit_entry: true,
        });
        await refresh({ silent: true });
    };

    const onTaskComplete = async (taskName: TaskName) => {
        if (taskName === 'follow_users') {
            // Backend validates follows — claim happens when status becomes completed.
            await refresh({ silent: true });
            return true;
        }

        if (claimedClientRef.current[taskName]) return true;
        claimedClientRef.current[taskName] = true;
        const claimed = await claim(taskName);
        if (!claimed) delete claimedClientRef.current[taskName];
        return claimed;
    };

    // Auto-claim Follow Us once the backend marks it completed.
    useEffect(() => {
        if (!isLoggedIn || !registered || actionPending || needsTwitter) return;
        const follow = taskByName.follow_users;
        if (follow?.status !== 'completed') return;
        if (claimedClientRef.current.follow_users) return;
        claimedClientRef.current.follow_users = true;
        void claim('follow_users');
    }, [actionPending, claim, isLoggedIn, needsTwitter, registered, taskByName.follow_users]);

    return (
        <section className="space-y-6 sm:space-y-10" data-purpose="quest-verification" id="quests">
            <h2 className="font-rise text-brand-cream comic-stroke text-center text-5xl leading-[60px] sm:text-[70px] sm:leading-[70px]">
                SOCIAL QUESTS
            </h2>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="bg-brand-parchment comic-border-thick shadow-comic-lg space-y-3 rounded-[20px] p-[22px] sm:space-y-4 sm:rounded-3xl sm:p-8 lg:col-span-2">
                    <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:flex-wrap sm:gap-4 sm:text-left">
                        <div>
                            <div className="text-brand-deepred font-mono text-xs font-bold tracking-widest uppercase">
                                <Trans>QUEST GUIDE</Trans>
                            </div>
                            <h3 className="font-chango text-brand-deepred text-xl sm:text-2xl">
                                <Trans>Complete social quests and verify eligibility</Trans>
                            </h3>
                        </div>
                        {showHeaderVerify ? (
                            <button
                                className="font-bungee comic-border-thick shadow-comic-sm flex-shrink-0 rounded-[10px] bg-[#ce261e] px-[22px] py-[11px] text-xs text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 sm:rounded-[10px]"
                                disabled={actionPending}
                                onClick={() => void onHeaderVerify()}
                                type="button"
                            >
                                <Trans>VERIFY now ⚡</Trans>
                            </button>
                        ) : (
                            <div className="flex flex-col items-center gap-1">
                                <span className="text-brand-deepred font-fredoka text-xs font-medium">
                                    <Trans>Progress: {progressPct}% complete</Trans>
                                </span>
                                <div className="comic-border-thick h-3 w-40 overflow-hidden rounded-full bg-gray-200">
                                    <div
                                        className="bg-brand-red h-full rounded-full"
                                        style={{ width: `${progressPct}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="space-y-3">
                        {TASK_ORDER.map((taskName) => (
                            <QuestRow
                                disabled={actionPending}
                                key={taskName}
                                needsTwitter={needsTwitter}
                                onSignInTwitter={signInTwitter}
                                onStart={ensureReady}
                                onComplete={() => onTaskComplete(taskName)}
                                followTask={taskByName.follow_users}
                                task={taskByName[taskName]}
                                taskName={taskName}
                            />
                        ))}
                    </div>

                    {!isLoggedIn ? (
                        <p className="font-fredoka text-center text-xs font-semibold text-gray-600 sm:text-left">
                            <Trans>Log in with your Firefly account to track and claim quests.</Trans>
                        </p>
                    ) : null}
                </div>

                <div className="bg-brand-cream comic-border-thick shadow-comic-lg flex h-full flex-col justify-between gap-3 rounded-[20px] p-[22px] sm:gap-4 sm:rounded-3xl sm:p-6">
                    <div className="space-y-4">
                        <div className="flex items-center space-x-2">
                            <span className="text-2xl">📋</span>
                            <h4 className="font-chango text-brand-deepred text-lg">
                                <Trans>Draw participation rules</Trans>
                            </h4>
                        </div>
                        <ul className="font-fredoka space-y-3 text-xs font-semibold text-gray-800 sm:text-sm">
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">01.</span>
                                <span>
                                    <Trans>
                                        Each Firefly account gets one SG${prizeAmount} voucher draw entry. Duplicate,
                                        automated, or fraudulent entries will be disqualified.
                                    </Trans>
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">02.</span>
                                <span>
                                    <Trans>
                                        Winners&apos; follow status and activity authenticity will be verified; entries
                                        that don&apos;t qualify will be replaced by backup winners.
                                    </Trans>
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">03.</span>
                                <span>
                                    <Trans>
                                        Entries are drawn randomly across three rounds, not first-come-first-served.
                                    </Trans>
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">04.</span>
                                <span>
                                    <Trans>
                                        Vouchers are valid only at the Marina Bay Sands, Bugis+, and Marina Square
                                        Haidilao branches in Singapore, and must be redeemed by October 31, 2026.
                                    </Trans>
                                </span>
                            </li>
                        </ul>
                    </div>
                    <a
                        className="bg-brand-parchment comic-border-thick flex w-full flex-shrink-0 items-center justify-center rounded-xl border-dashed p-3 text-center"
                        href="https://t.me/fireflyapp"
                        rel="noopener noreferrer"
                        target="_blank"
                    >
                        <span className="text-brand-darkred font-mono text-xs font-bold">
                            <Trans>CONTACT US</Trans>
                        </span>
                    </a>
                </div>
            </div>
        </section>
    );
});
