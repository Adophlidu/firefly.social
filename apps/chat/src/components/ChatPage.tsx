'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NotFound } from '@dimensiondev/ui/NotFound';
import { t } from '@lingui/core/macro';
import NextLink from 'next/link.js';
import { useEffect, useState } from 'react';

import { ChatSession } from '#/components/ChatSession.js';
import { type ChatSessionHistory, getSessionHistory } from '#/lib/api.js';

// next/link has no `exports` map entry for this subpath, so nodenext-style
// resolution needs the explicit `.js` — which then resolves to the CJS
// interop shape, not the plain default export. Same pattern as apps/web's
// src/esm/Link.ts.
const Link = NextLink as unknown as typeof NextLink.default;

interface ChatPageProps {
    sessionId: string | null;
}

interface LoadedSession {
    sessionId: string | null;
    history: ChatSessionHistory | null;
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
 */
export function ChatPage({ sessionId }: ChatPageProps) {
    const [loaded, setLoaded] = useState<LoadedSession | null>(sessionId ? null : { sessionId: null, history: null });
    const [notFound, setNotFound] = useState(false);
    const [blankChatNonce, setBlankChatNonce] = useState(0);

    useEffect(() => {
        if (!sessionId) {
            setLoaded({ sessionId: null, history: null });
            setNotFound(false);
            return;
        }
        let cancelled = false;
        setNotFound(false);
        getSessionHistory(sessionId)
            .then((data) => {
                if (cancelled) return;
                setLoaded({ sessionId, history: data });
            })
            .catch(() => {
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
                    key={loaded.sessionId ?? `new-${blankChatNonce}`}
                    sessionId={loaded.sessionId}
                    initialData={loaded.history}
                    onResetBlankChat={() => setBlankChatNonce((n) => n + 1)}
                />
            ) : (
                <div className="flex size-full items-center justify-center">
                    <LoadingIcon size={28} className="text-second" />
                </div>
            )}
        </div>
    );
}
