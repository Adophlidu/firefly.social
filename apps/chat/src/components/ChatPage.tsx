'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { usePathname } from 'next/navigation.js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ChatSession } from '#/components/ChatSession.js';
import { CHAT_BASE_PATH } from '#/constants.js';
import { ApiError, type ChatSessionHistory, getSessionHistory } from '#/lib/api.js';
import { threadPath } from '#/lib/framePath.js';
import {
    cachedHistoryCursor,
    deleteCachedHistory,
    freshHistoryReplacesCache,
    mergeHistoryPage,
    readCachedHistory,
    writeCachedHistory,
} from '#/lib/historyCache.js';
import { isOpenTurnHistory, wasLeftMidTurn } from '#/lib/historyNeedsResume.js';
import {
    isHostFullscreenMessage,
    isHostOpenSessionMessage,
    requestHostCloseMediaViewer,
    requestHostIncognito,
    requestHostNewChat,
    requestHostSessionSwitchReady,
} from '#/lib/iframeBridge.js';
import { blankChatPath, hasIncognitoParam } from '#/lib/incognito.js';
import { loadEarlierThreads } from '#/lib/threadContinuation.js';

// A hung `/history` must not hold a cached mount's sends forever.
const CONFIRM_TIMEOUT_MS = 10_000;
// Matches the `duration-150` fade-out and the 150ms `chat-thread-fade-in`.
const THREAD_FADE_MS = 150;

interface LoadedSession {
    sessionId: string | null;
    history: ChatSessionHistory | null;
    /** The threads `history` continues, oldest first. */
    earlier?: readonly ChatSessionHistory[];
    /** `history` came from the local cache. */
    fromCache?: boolean;
    /** The fresh `/history` that confirmed a cached mount; only its metadata is applied. */
    latest?: ChatSessionHistory;
    /** The fresh `/history` contradicted the cache, so the session remounted from it. */
    replaced?: boolean;
    /** Mounted from the cache and `/history` has not answered yet; sends wait for it. */
    unconfirmed?: boolean;
}

/**
 * Fetches a thread's durable history before mounting `ChatSession`, which
 * calls `useEveAgent` — the hook's `initialEvents`/`initialSession` options
 * are read once at mount (see firefly_agent's doc/api.md), so they must be
 * ready before that mount happens. `ChatSession` still remounts on a
 * `sessionId` change (a stable per-conversation key is the supported way to
 * switch threads), and `loaded` only swaps to the new pair once its history
 * is ready. Meanwhile the previous conversation fades out and, if the new one
 * is still loading (not cached), a spinner holds until it fades in.
 *
 * A thread opened before mounts live from its cached history. The fresh
 * `/history` asks only for lines after that cache's stream cursor, then
 * refreshes metadata, and remounts the session when the answer no longer
 * extends the cache or reaches past a settled one (see
 * `freshHistoryReplacesCache`); sends wait for it. A thread this tab left
 * mid-turn skips painting the cache, but still asks from its cursor.
 *
 * The thread comes from the pathname, not the route param: New chat and a
 * brand-new chat's id mirror both use the raw History API (no server round
 * trip), which Next syncs into `usePathname` but not into route params.
 *
 * Incognito lives in this mount and `?incognito`, never in a thread URL: both
 * directions remount a blank chat, so a reload or a second tab cannot reopen one.
 *
 * `mini` is the host's mini window (`?mini=1`). It comes from the server render
 * and is kept for this mount's lifetime; every URL this frame writes carries it
 * again, so a reload stays mini.
 */
export function ChatPage({
    embedded,
    mini = false,
    initialIncognito = false,
}: {
    embedded: boolean;
    mini?: boolean;
    initialIncognito?: boolean;
}) {
    const sessionId = sessionIdFromPathname(usePathname());
    const [loaded, setLoaded] = useState<LoadedSession | null>(sessionId ? null : { sessionId: null, history: null });
    const [notFound, setNotFound] = useState(false);
    const [blankChatNonce, setBlankChatNonce] = useState(0);
    const [incognitoMode, setIncognitoMode] = useState(initialIncognito);
    // The host owns this and reports it, including to a frame it just remounted.
    const [isFullscreen, setIsFullscreen] = useState(false);
    const incognitoModeRef = useRef(incognitoMode);
    incognitoModeRef.current = incognitoMode;
    // A real thread is never shown as incognito: the private flag is only read when a session is created.
    const isIncognito = incognitoMode && sessionId === null;
    const switchIncognito = useCallback(
        (incognito: boolean) => {
            setIncognitoMode(incognito);
            setBlankChatNonce((n) => n + 1);
            window.history.replaceState(null, '', blankChatPath(CHAT_BASE_PATH, { embedded, mini, incognito }));
            requestHostIncognito(incognito);
        },
        [embedded, mini],
    );

    // Same as the header's New chat: no router navigation (the dynamic root layout waits on a
    // server render), the host is told, and the pathname change swaps in a blank chat. Mini
    // replaces: a same-origin frame's pushed entry lands in the host tab's history.
    const startNewChat = useCallback(() => {
        requestHostCloseMediaViewer();
        requestHostNewChat();
        const blankPath = blankChatPath(CHAT_BASE_PATH, { embedded: false, mini, incognito: false });
        if (mini) window.history.replaceState(null, '', blankPath);
        else window.history.pushState(null, '', blankPath);
    }, [mini]);

    // Back or Forward over this frame's own entries: the address decides the mode.
    useEffect(() => {
        const listener = () => {
            const incognito = hasIncognitoParam(window.location.search);
            if (incognito === incognitoModeRef.current) return;
            setIncognitoMode(incognito);
            setBlankChatNonce((n) => n + 1);
            requestHostIncognito(incognito);
        };
        window.addEventListener('popstate', listener);
        return () => window.removeEventListener('popstate', listener);
    }, []);
    // A settled mount does not resume, so newer turns arrive only with `latest`.
    const handleOutdated = useCallback(() => {
        setLoaded((prev) =>
            prev?.sessionId && prev.latest
                ? { sessionId: prev.sessionId, history: prev.latest, earlier: prev.earlier, replaced: true }
                : prev,
        );
    }, []);
    // Id the mounted ChatSession moved to: a blank chat got one from its first stream, or an ended
    // thread went on in a new session. The URL mirrors it, but that live ChatSession is already
    // showing the thread and must not remount.
    const adoptedSessionIdRef = useRef<string | null>(null);

    // Embedded: the host's drawer switches threads here instead of reloading this frame.
    // replaceState, since the host owns the tab's history and mirrors the push.
    useEffect(() => {
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (isHostFullscreenMessage(event.data)) {
                setIsFullscreen(event.data.enabled);
                return;
            }
            if (!isHostOpenSessionMessage(event.data)) return;
            const nextId = event.data.sessionId;
            window.history.replaceState(null, '', threadPath(CHAT_BASE_PATH, nextId, { embedded, mini }));
        };
        window.addEventListener('message', listener);
        requestHostSessionSwitchReady();
        return () => window.removeEventListener('message', listener);
    }, [embedded, mini]);

    useEffect(() => {
        if (!sessionId) {
            adoptedSessionIdRef.current = null;
            setLoaded((prev) => (prev && prev.sessionId === null ? prev : { sessionId: null, history: null }));
            setNotFound(false);
            return;
        }
        if (sessionId === adoptedSessionIdRef.current) return;
        adoptedSessionIdRef.current = null;
        let cancelled = false;
        let shownFromCache = false;
        let confirmTimer: number | undefined;
        setNotFound(false);
        const releaseUnconfirmed = () =>
            setLoaded((prev) =>
                prev?.sessionId === sessionId && prev.unconfirmed ? { ...prev, unconfirmed: false } : prev,
            );
        // Left mid-turn: the cache predates that turn, so don't paint it. Its
        // cursor is still the line the new turn continues from.
        const skipCache = wasLeftMidTurn(sessionId);
        // A thread that was continued opens where the conversation now stands.
        const followContinuation = ({ session }: ChatSessionHistory) => {
            if (!session.continuedBy) return false;
            window.history.replaceState(null, '', threadPath(CHAT_BASE_PATH, session.continuedBy, { embedded, mini }));
            return true;
        };
        void (async () => {
            const cached = await readCachedHistory(sessionId);
            if (cancelled || (cached && followContinuation(cached))) return;
            const reusable = cached && !isOpenTurnHistory(cached) ? cached : null;
            if (cached && !reusable) void deleteCachedHistory(sessionId);
            const requestedFrom = reusable ? cachedHistoryCursor(reusable) : undefined;
            const pending = getSessionHistory(sessionId, requestedFrom);
            // Awaited below, after what the cache needs; a failure meanwhile is not unhandled.
            pending.catch(() => {});
            const cachedEarlier = reusable ? await loadEarlierThreads(reusable.session) : [];
            if (cancelled) return;
            if (!skipCache && reusable) {
                shownFromCache = true;
                setNotFound(false);
                setLoaded({
                    sessionId,
                    history: reusable,
                    earlier: cachedEarlier,
                    fromCache: true,
                    unconfirmed: true,
                });
                confirmTimer = window.setTimeout(releaseUnconfirmed, CONFIRM_TIMEOUT_MS);
            }
            try {
                const page = await pending;
                window.clearTimeout(confirmTimer);
                const data =
                    reusable && requestedFrom !== undefined ? mergeHistoryPage(reusable, page, requestedFrom) : page;
                void writeCachedHistory(sessionId, data);
                if (cancelled || followContinuation(data)) return;
                const earlier =
                    reusable && reusable.session.continuedFrom === data.session.continuedFrom
                        ? cachedEarlier
                        : await loadEarlierThreads(data.session);
                if (cancelled) return;
                setLoaded((prev) => {
                    if (prev?.sessionId !== sessionId || !prev.fromCache || !prev.history) {
                        return { sessionId, history: data, earlier };
                    }
                    return freshHistoryReplacesCache(prev.history, data)
                        ? { sessionId, history: data, earlier, replaced: true }
                        : { ...prev, latest: data, unconfirmed: false };
                });
            } catch (error: unknown) {
                window.clearTimeout(confirmTimer);
                // Only a 404 says the thread is gone. A network error, timeout or 5xx
                // keeps the cached copy on screen and on disk for the next open.
                const isMissing = error instanceof ApiError && error.status === 404;
                if (isMissing) void deleteCachedHistory(sessionId);
                if (cancelled) return;
                // No `/history` is coming, so the cached mount stops holding sends.
                if (!isMissing && shownFromCache) {
                    releaseUnconfirmed();
                    return;
                }
                // The fetch failed, so a stale cache beats nothing. A mid-turn
                // reopen did not paint it, but it is still the settled prefix.
                if (!isMissing && reusable) {
                    setNotFound(false);
                    setLoaded({
                        sessionId,
                        history: reusable,
                        earlier: cachedEarlier,
                        fromCache: true,
                        unconfirmed: false,
                    });
                    return;
                }
                // Without a cache, a failed fetch lands on the friendly empty state,
                // not a raw "Failed to fetch".
                setNotFound(true);
            }
        })();
        return () => {
            cancelled = true;
            window.clearTimeout(confirmTimer);
        };
    }, [sessionId, embedded, mini]);

    // `loaded` for the thread in the URL, or null while it is still loading. A mount whose
    // adopted id the URL now mirrors is still current.
    const isLoadedCurrent =
        !!loaded && (loaded.sessionId === sessionId || (!!sessionId && sessionId === adoptedSessionIdRef.current));
    const target = isLoadedCurrent ? loaded : null;

    // Switching threads fades the old one out right away. A thread that is ready by
    // then (e.g. cached) mounts with `chat-thread-fade-in`; otherwise a spinner holds
    // until it loads, then it fades in. Updates within a thread pass through.
    const [shown, setShown] = useState(target);
    const [isFadingIn, setIsFadingIn] = useState(false);
    const targetRef = useRef(target);
    targetRef.current = target;
    const isSameThread = !!shown && !!target && shown.sessionId === target.sessionId;
    const isSwitching = !!shown && !isSameThread;
    if (isSameThread && shown !== target) setShown(target);
    if (!shown && target) {
        setShown(target);
        setIsFadingIn(true);
    }
    useEffect(() => {
        if (!isSwitching) return;
        const timer = window.setTimeout(() => {
            const next = targetRef.current;
            setShown(next);
            if (next) setIsFadingIn(true);
        }, THREAD_FADE_MS);
        return () => window.clearTimeout(timer);
    }, [isSwitching]);
    useEffect(() => {
        if (!isFadingIn) return;
        const timer = window.setTimeout(() => setIsFadingIn(false), THREAD_FADE_MS);
        return () => window.clearTimeout(timer);
    }, [isFadingIn]);

    return (
        <div className="chat-shell relative h-dvh w-full bg-primaryBottom">
            {notFound ? (
                <NoResultsFallback
                    fill
                    message={t`Conversation not found`}
                    action={
                        <ActionButton size="sm" onClick={startNewChat}>
                            {t`Start a new chat`}
                        </ActionButton>
                    }
                />
            ) : shown ? (
                <ChatSession
                    key={
                        shown.sessionId
                            ? `${shown.sessionId}${shown.replaced ? ':replaced' : ''}`
                            : `new-${blankChatNonce}`
                    }
                    sessionId={shown.sessionId}
                    initialData={shown.history}
                    earlierData={shown.earlier ?? EMPTY_LIST}
                    latestData={shown.latest ?? null}
                    isHistoryUnconfirmed={shown.unconfirmed === true}
                    initialEmbedded={embedded}
                    mini={mini}
                    isIncognito={isIncognito}
                    onEnterIncognito={() => switchIncognito(true)}
                    onExitIncognito={() => switchIncognito(false)}
                    isFullscreen={isFullscreen}
                    onResetBlankChat={() => setBlankChatNonce((n) => n + 1)}
                    onSessionAssigned={(id) => {
                        adoptedSessionIdRef.current = id;
                    }}
                    onOutdated={handleOutdated}
                    className={cn({
                        'opacity-0 transition-opacity duration-150 ease-out motion-reduce:transition-none': isSwitching,
                        'animate-[chat-thread-fade-in_150ms_ease-out] motion-reduce:animate-none':
                            isFadingIn && !isSwitching,
                    })}
                />
            ) : (
                <div className="flex size-full animate-[chat-thread-fade-in_150ms_ease-out] items-center justify-center motion-reduce:animate-none">
                    <LoadingIcon size="lg" className="text-second" />
                </div>
            )}
        </div>
    );
}

/** `usePathname` omits the basePath: `/` is a blank chat, `/<id>` a thread. */
function sessionIdFromPathname(pathname: string): string | null {
    return pathname.split('/')[1] || null;
}
