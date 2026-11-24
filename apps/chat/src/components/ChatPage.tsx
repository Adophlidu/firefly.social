'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NotFound, type NotFoundLinkProps } from '@dimensiondev/ui/NotFound';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import NextLink from 'next/link.js';
import { usePathname } from 'next/navigation.js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ChatSession } from '#/components/ChatSession.js';
import { CHAT_BASE_PATH } from '#/constants.js';
import { ApiError, type ChatSessionHistory, getSessionHistory } from '#/lib/api.js';
import { threadPath } from '#/lib/framePath.js';
import {
    deleteCachedHistory,
    freshHistoryReplacesCache,
    readCachedHistory,
    writeCachedHistory,
} from '#/lib/historyCache.js';
import { isOpenTurnHistory, wasLeftMidTurn } from '#/lib/historyNeedsResume.js';
import {
    isHostFullscreenMessage,
    isHostOpenSessionMessage,
    requestHostIncognito,
    requestHostSessionSwitchReady,
} from '#/lib/iframeBridge.js';
import { blankChatPath, hasIncognitoParam } from '#/lib/incognito.js';

// A hung `/history` must not hold a cached mount's sends forever.
const CONFIRM_TIMEOUT_MS = 10_000;
// Matches the `duration-150` fade-out and the 150ms `chat-thread-fade-in`.
const THREAD_FADE_MS = 150;

// next/link has no `exports` map entry for this subpath, so nodenext-style
// resolution needs the explicit `.js` — which then resolves to the CJS
// interop shape, not the plain default export. Same pattern as apps/web's
// src/esm/Link.ts.
const Link = NextLink as unknown as typeof NextLink.default;

/**
 * The host's mini window replaces instead of pushing: a same-origin frame's pushed entry lands in
 * the host tab's history, and the tab's Back button would only step this frame back.
 */
function ReplaceLink(props: NotFoundLinkProps) {
    return <Link {...props} replace />;
}

interface LoadedSession {
    sessionId: string | null;
    history: ChatSessionHistory | null;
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
 * `/history` then refreshes metadata, and remounts the session when it no
 * longer extends the cache or reaches past a settled one (see
 * `freshHistoryReplacesCache`); sends wait for it. A thread this tab left
 * mid-turn skips the cache.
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
            prev?.sessionId && prev.latest ? { sessionId: prev.sessionId, history: prev.latest, replaced: true } : prev,
        );
    }, []);
    // Id a blank chat got from its first stream; the URL mirrors it, but that
    // live ChatSession is already showing the thread and must not remount.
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
        let settled = false;
        let shownFromCache = false;
        let fetchFailed = false;
        let confirmTimer: number | undefined;
        setNotFound(false);
        const releaseUnconfirmed = () =>
            setLoaded((prev) =>
                prev?.sessionId === sessionId && prev.unconfirmed ? { ...prev, unconfirmed: false } : prev,
            );
        // Left mid-turn: the cache predates that turn, so wait for `/history`.
        const skipCache = wasLeftMidTurn(sessionId);
        const showCached = () =>
            readCachedHistory(sessionId).then((cached) => {
                if (cancelled || settled || !cached) return;
                if (isOpenTurnHistory(cached)) {
                    void deleteCachedHistory(sessionId);
                    return;
                }
                shownFromCache = true;
                // A failed fetch may have landed first; the cached thread still stands.
                setNotFound(false);
                setLoaded({ sessionId, history: cached, fromCache: true, unconfirmed: !fetchFailed });
                if (!fetchFailed) confirmTimer = window.setTimeout(releaseUnconfirmed, CONFIRM_TIMEOUT_MS);
            });
        if (!skipCache) void showCached();
        getSessionHistory(sessionId)
            .then((data) => {
                settled = true;
                window.clearTimeout(confirmTimer);
                void writeCachedHistory(sessionId, data);
                if (cancelled) return;
                setLoaded((prev) => {
                    if (prev?.sessionId !== sessionId || !prev.fromCache || !prev.history) {
                        return { sessionId, history: data };
                    }
                    return freshHistoryReplacesCache(prev.history, data)
                        ? { sessionId, history: data, replaced: true }
                        : { ...prev, latest: data, unconfirmed: false };
                });
            })
            .catch((error: unknown) => {
                // Only a 404 says the thread is gone. A network error, timeout or 5xx
                // keeps the cached copy on screen and on disk for the next open.
                const isMissing = error instanceof ApiError && error.status === 404;
                fetchFailed = true;
                if (isMissing) {
                    settled = true;
                    void deleteCachedHistory(sessionId);
                }
                if (cancelled) return;
                // No `/history` is coming, so the cached mount stops holding sends.
                if (!isMissing && shownFromCache) {
                    releaseUnconfirmed();
                    return;
                }
                // The fetch failed, so a stale cache beats nothing.
                if (!isMissing && skipCache) {
                    void showCached().then(() => {
                        if (!cancelled && !shownFromCache) setNotFound(true);
                    });
                    return;
                }
                // Without a cache, a failed fetch lands on the friendly empty state,
                // not a raw "Failed to fetch".
                setNotFound(true);
            });
        return () => {
            cancelled = true;
            window.clearTimeout(confirmTimer);
        };
    }, [sessionId]);

    // `loaded` for the thread in the URL, or null while it is still loading. A blank
    // chat whose adopted id the URL now mirrors is still current.
    const isLoadedCurrent =
        !!loaded &&
        (loaded.sessionId === sessionId ||
            (loaded.sessionId === null && !!sessionId && sessionId === adoptedSessionIdRef.current));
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
                <div className="flex size-full flex-col">
                    <NotFound
                        text={t`Conversation not found.`}
                        search={{
                            text: t`Start a new chat`,
                            href: mini ? blankChatPath('/', { embedded, mini, incognito: false }) : '/',
                        }}
                        LinkComponent={mini ? ReplaceLink : Link}
                    />
                </div>
            ) : shown ? (
                <ChatSession
                    key={
                        shown.sessionId
                            ? `${shown.sessionId}${shown.replaced ? ':replaced' : ''}`
                            : `new-${blankChatNonce}`
                    }
                    sessionId={shown.sessionId}
                    initialData={shown.history}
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
