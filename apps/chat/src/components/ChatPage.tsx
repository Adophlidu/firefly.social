'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NotFound } from '@dimensiondev/ui/NotFound';
import { t } from '@lingui/core/macro';
import NextLink from 'next/link.js';
import { usePathname } from 'next/navigation.js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ChatSession } from '#/components/ChatSession.js';
import { CHAT_BASE_PATH } from '#/constants.js';
import { ApiError, type ChatSessionHistory, getSessionHistory } from '#/lib/api.js';
import {
    deleteCachedHistory,
    isHistoryPrefix,
    readCachedHistory,
    shouldPreferMidTurnCache,
    writeCachedHistory,
} from '#/lib/historyCache.js';
import { historyNeedsResume, wasLeftMidTurn } from '#/lib/historyNeedsResume.js';
import { isHostOpenSessionMessage, requestHostSessionSwitchReady } from '#/lib/iframeBridge.js';
import { requestSandboxFileFocus } from '#/lib/sandboxFileFocus.js';

// next/link has no `exports` map entry for this subpath, so nodenext-style
// resolution needs the explicit `.js` — which then resolves to the CJS
// interop shape, not the plain default export. Same pattern as apps/web's
// src/esm/Link.ts.
const Link = NextLink as unknown as typeof NextLink.default;

interface LoadedSession {
    sessionId: string | null;
    history: ChatSessionHistory | null;
    /** `history` came from the local cache. */
    fromCache?: boolean;
    /** The fresh `/history` that confirmed a cached mount; only its metadata is applied. */
    latest?: ChatSessionHistory;
    /** The fresh `/history` contradicted the cache, so the session remounted from it. */
    replaced?: boolean;
}

/**
 * Fetches a thread's durable history before mounting `ChatSession`, which
 * calls `useEveAgent` — the hook's `initialEvents`/`initialSession` options
 * are read once at mount (see firefly_agent's doc/api.md), so they must be
 * ready before that mount happens. `ChatSession` still remounts on a
 * `sessionId` change (a stable per-conversation key is the supported way to
 * switch threads), but `loaded` only swaps to the new pair once its fetch
 * resolves — so the previous conversation keeps rendering right up to the
 * atomic swap instead of the whole page dropping to a bare spinner.
 *
 * A thread opened before mounts live from its cached history. The fresh
 * `/history` then refreshes metadata, and remounts the session when it no
 * longer extends the cache, or when it adds turns to a settled mount that did
 * not resume (see `historyNeedsResume`).
 *
 * The thread comes from the pathname, not the route param: New chat and a
 * brand-new chat's id mirror both use the raw History API (no server round
 * trip), which Next syncs into `usePathname` but not into route params.
 */
export function ChatPage({ embedded, focusFile }: { embedded: boolean; focusFile?: string }) {
    const sessionId = sessionIdFromPathname(usePathname());
    const [loaded, setLoaded] = useState<LoadedSession | null>(sessionId ? null : { sessionId: null, history: null });
    const [notFound, setNotFound] = useState(false);
    const [blankChatNonce, setBlankChatNonce] = useState(0);
    // A settled mount does not resume, so newer turns arrive only with `latest`.
    const handleOutdated = useCallback(() => {
        setLoaded((prev) =>
            prev?.sessionId && prev.latest ? { sessionId: prev.sessionId, history: prev.latest, replaced: true } : prev,
        );
    }, []);
    // Id a blank chat got from its first stream; the URL mirrors it, but that
    // live ChatSession is already showing the thread and must not remount.
    const adoptedSessionIdRef = useRef<string | null>(null);

    // History Files' "go to chat" opens the thread with the file to scroll to.
    const initialSessionIdRef = useRef(sessionId);
    useEffect(() => {
        if (focusFile && initialSessionIdRef.current) requestSandboxFileFocus(initialSessionIdRef.current, focusFile);
    }, [focusFile]);

    // Embedded: the host's drawer switches threads here instead of reloading this frame.
    // replaceState, since the host owns the tab's history and mirrors the push.
    useEffect(() => {
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (!isHostOpenSessionMessage(event.data)) return;
            const { sessionId: nextId, focusFile: file } = event.data;
            if (file) requestSandboxFileFocus(nextId, file);
            window.history.replaceState(null, '', `${CHAT_BASE_PATH}/${nextId}${embedded ? '?embedded=1' : ''}`);
        };
        window.addEventListener('message', listener);
        requestHostSessionSwitchReady();
        return () => window.removeEventListener('message', listener);
    }, [embedded]);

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
        setNotFound(false);
        void readCachedHistory(sessionId).then((cached) => {
            if (cancelled || settled || !cached) return;
            shownFromCache = true;
            // A failed fetch may have landed first; the cached thread still stands.
            setNotFound(false);
            setLoaded({ sessionId, history: cached, fromCache: true });
        });
        getSessionHistory(sessionId)
            .then((data) => {
                settled = true;
                void writeCachedHistory(sessionId, data);
                if (cancelled) return;
                setLoaded((prev) => {
                    if (prev?.sessionId !== sessionId || !prev.fromCache || !prev.history) {
                        return { sessionId, history: data };
                    }
                    if (isHistoryPrefix(prev.history, data)) return { ...prev, latest: data };
                    // Mid-turn cache can be ahead of `/history` (which may omit an
                    // in-flight turn). Keep it so reopen still paints the user row
                    // and resumes instead of snapping back to a settled prefix.
                    if (
                        shouldPreferMidTurnCache(
                            prev.history,
                            data,
                            historyNeedsResume(prev.history.events) || wasLeftMidTurn(sessionId),
                        )
                    ) {
                        return prev;
                    }
                    return { sessionId, history: data, replaced: true };
                });
            })
            .catch((error: unknown) => {
                // Only a 404 says the thread is gone. A network error, timeout or 5xx
                // keeps the cached copy on screen and on disk for the next open.
                const isMissing = error instanceof ApiError && error.status === 404;
                if (isMissing) {
                    settled = true;
                    void deleteCachedHistory(sessionId);
                }
                // Without a cache, a failed fetch lands on the friendly empty state,
                // not a raw "Failed to fetch".
                if (cancelled || (!isMissing && shownFromCache)) return;
                setNotFound(true);
            });
        return () => {
            cancelled = true;
        };
    }, [sessionId]);

    return (
        <div className="chat-shell relative h-dvh w-full bg-primaryBottom">
            {notFound ? (
                <div className="flex size-full flex-col">
                    <NotFound
                        text={t`Conversation not found.`}
                        search={{ text: t`Start a new chat`, href: '/' }}
                        LinkComponent={Link}
                    />
                </div>
            ) : loaded ? (
                <ChatSession
                    key={
                        loaded.sessionId
                            ? `${loaded.sessionId}${loaded.replaced ? ':replaced' : ''}`
                            : `new-${blankChatNonce}`
                    }
                    sessionId={loaded.sessionId}
                    initialData={loaded.history}
                    latestData={loaded.latest ?? null}
                    initialEmbedded={embedded}
                    onResetBlankChat={() => setBlankChatNonce((n) => n + 1)}
                    onSessionAssigned={(id) => {
                        adoptedSessionIdRef.current = id;
                    }}
                    onOutdated={handleOutdated}
                />
            ) : (
                <div className="flex size-full items-center justify-center">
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
