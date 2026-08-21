'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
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
    const [error, setError] = useState<string | null>(null);
    const [blankChatNonce, setBlankChatNonce] = useState(0);

    useEffect(() => {
        if (!sessionId) {
            setLoaded({ sessionId: null, history: null });
            setError(null);
            return;
        }
        let cancelled = false;
        setError(null);
        getSessionHistory(sessionId)
            .then((data) => {
                if (cancelled) return;
                setLoaded({ sessionId, history: data });
            })
            .catch((err: unknown) => {
                if (cancelled) return;
                setError(err instanceof Error ? err.message : t`Conversation not found.`);
            });
        return () => {
            cancelled = true;
        };
    }, [sessionId]);

    return (
        <div className="chat-shell relative h-dvh w-full bg-primaryBottom">
            {error ? (
                <div className="flex size-full flex-col items-center justify-center gap-3">
                    <p className="text-sm text-second">{error}</p>
                    <Link href="/" className="text-sm font-bold text-link">
                        <Trans>Start a new chat</Trans>
                    </Link>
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
