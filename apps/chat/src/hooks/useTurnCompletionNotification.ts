import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { useEffect, useRef } from 'react';

import { requestHostChatNotification } from '#/lib/iframeBridge.js';
import { extractAssistantSummary, shouldNotifyOnTurnEnd } from '#/lib/turnSummary.js';

interface Options {
    readonly isBusy: boolean;
    readonly lastAssistantMessage: ChatMessage | undefined;
    readonly sessionId: string | null;
    readonly embedded: boolean;
    readonly locale: string;
}

/**
 * When an agent turn settles, ask the host to raise an in-app notification
 * card with a one-line summary of the reply. The host decides whether the
 * user was actually watching and suppresses it if so.
 *
 * Arms only after observing a fresh idle→busy transition in this mount, so a
 * page load or a resumed in-flight turn settling does not fire a stale card.
 * Embedded-only: a standalone `/chat` load has no host.
 */
export function useTurnCompletionNotification({
    isBusy,
    lastAssistantMessage,
    sessionId,
    embedded,
    locale,
}: Options): void {
    const previousBusyRef = useRef(isBusy);
    const armedRef = useRef(false);
    const lastMessageRef = useRef(lastAssistantMessage);
    lastMessageRef.current = lastAssistantMessage;
    const sessionIdRef = useRef(sessionId);
    sessionIdRef.current = sessionId;
    const embeddedRef = useRef(embedded);
    embeddedRef.current = embedded;
    const localeRef = useRef(locale);
    localeRef.current = locale;

    useEffect(() => {
        const previousBusy = previousBusyRef.current;
        previousBusyRef.current = isBusy;

        // A real send flips idle→busy; that is the only thing that arms us.
        if (!previousBusy && isBusy) armedRef.current = true;

        if (!shouldNotifyOnTurnEnd(armedRef.current, previousBusy, isBusy)) return;
        armedRef.current = false;

        if (!embeddedRef.current || !sessionIdRef.current) return;

        const summary = extractAssistantSummary(lastMessageRef.current, localeRef.current);
        if (!summary) return;

        requestHostChatNotification(sessionIdRef.current, summary);
    }, [isBusy]);
}
