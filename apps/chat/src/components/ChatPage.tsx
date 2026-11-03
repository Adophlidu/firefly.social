'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NotFound } from '@dimensiondev/ui/NotFound';
import { t } from '@lingui/core/macro';
import NextLink from 'next/link.js';
import { usePathname } from 'next/navigation.js';
import { useEffect, useRef, useState } from 'react';

import { ChatSession } from '#/components/ChatSession.js';
import { type ChatSessionHistory, getSessionHistory } from '#/lib/api.js';
import { deleteCachedHistory, readCachedHistory, writeCachedHistory } from '#/lib/historyCache.js';
import { requestSandboxFileFocus } from '#/lib/sandboxFileFocus.js';

// next/link has no `exports` map entry for this subpath, so nodenext-style
// resolution needs the explicit `.js` — which then resolves to the CJS
// interop shape, not the plain default export. Same pattern as apps/web's
// src/esm/Link.ts.
const Link = NextLink as unknown as typeof NextLink.default;

interface LoadedSession {
    sessionId: string | null;
    history: ChatSessionHistory | null;
    /** Rendered from the local cache while `/history` is in flight. */
    preview?: boolean;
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
 * A thread opened before paints from its cached history first, as a read-only
 * preview; the fresh response then remounts it as the live session.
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
    // Id a blank chat got from its first stream; the URL mirrors it, but that
    // live ChatSession is already showing the thread and must not remount.
    const adoptedSessionIdRef = useRef<string | null>(null);

    // History Files' "go to chat" opens the thread with the file to scroll to.
    const initialSessionIdRef = useRef(sessionId);
    useEffect(() => {
        if (focusFile && initialSessionIdRef.current) requestSandboxFileFocus(initialSessionIdRef.current, focusFile);
    }, [focusFile]);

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
        setNotFound(false);
        void readCachedHistory(sessionId).then((cached) => {
            if (cancelled || settled || !cached) return;
            setLoaded({ sessionId, history: cached, preview: true });
        });
        getSessionHistory(sessionId)
            .then((data) => {
                settled = true;
                void writeCachedHistory(sessionId, data);
                if (cancelled) return;
                setLoaded({ sessionId, history: data });
            })
            .catch(() => {
                settled = true;
                void deleteCachedHistory(sessionId);
                // A missing thread and a failed history fetch land the same place for
                // the user — surface the friendly empty state, not a raw "Failed to fetch".
                if (cancelled) return;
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
                            ? `${loaded.sessionId}${loaded.preview ? ':preview' : ''}`
                            : `new-${blankChatNonce}`
                    }
                    sessionId={loaded.sessionId}
                    initialData={loaded.history}
                    preview={loaded.preview ?? false}
                    initialEmbedded={embedded}
                    onResetBlankChat={() => setBlankChatNonce((n) => n + 1)}
                    onSessionAssigned={(id) => {
                        adoptedSessionIdRef.current = id;
                    }}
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
