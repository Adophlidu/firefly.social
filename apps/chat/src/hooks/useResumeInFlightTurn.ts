import { Client, isCurrentTurnBoundaryEvent, type MessageStreamEvent } from 'eve/client';
import { useEffect, useRef, useState } from 'react';

import { EVE_HOST } from '#/constants.js';
import { getSessionHistory } from '#/lib/api.js';
import { getAuthHeaders } from '#/lib/auth.js';
import {
    catchUpCompletedTurnEvents,
    consumeUntilTurnBoundary,
    readLatestStreamEvent,
    shouldResumeInFlightTurn,
} from '#/lib/resumeInFlightTurn.js';

interface UseResumeInFlightTurnOptions {
    readonly continuationToken: string | undefined;
    readonly enabled: boolean;
    readonly events: readonly MessageStreamEvent[];
    readonly onError: (error: Error) => void;
    readonly onSettled: (extra: readonly MessageStreamEvent[]) => void;
    readonly sessionId: string | undefined;
}

/**
 * Reattaches to a durable in-flight turn after a reload. `useEveAgent` only
 * opens a stream inside `send()`, so a refresh would otherwise freeze on the
 * history prefix while the server keeps running.
 */
export function useResumeInFlightTurn({
    continuationToken,
    enabled,
    events,
    onError,
    onSettled,
    sessionId,
}: UseResumeInFlightTurnOptions): {
    isResuming: boolean;
    overlayEvents: readonly MessageStreamEvent[];
} {
    const [overlayEvents, setOverlayEvents] = useState<readonly MessageStreamEvent[]>([]);
    const [isResuming, setIsResuming] = useState(() => enabled && !!sessionId && shouldResumeInFlightTurn(events));
    const eventsRef = useRef(events);
    const continuationTokenRef = useRef(continuationToken);
    const onErrorRef = useRef(onError);
    const onSettledRef = useRef(onSettled);
    eventsRef.current = events;
    continuationTokenRef.current = continuationToken;
    onErrorRef.current = onError;
    onSettledRef.current = onSettled;

    useEffect(() => {
        if (!enabled || !sessionId) {
            setIsResuming(false);
            return;
        }
        const prefix = eventsRef.current;
        if (!shouldResumeInFlightTurn(prefix)) {
            setIsResuming(false);
            return;
        }

        const session = new Client({ headers: getAuthHeaders, host: EVE_HOST }).session({
            continuationToken: continuationTokenRef.current,
            sessionId,
            streamIndex: prefix.length,
        });
        const controller = new AbortController();
        const extra: MessageStreamEvent[] = [];
        let settled = false;
        setOverlayEvents([]);
        setIsResuming(true);

        const finish = (result: readonly MessageStreamEvent[]) => {
            if (settled) return;
            settled = true;
            controller.abort();
            if (result.length > 0) {
                onSettledRef.current(result);
                return;
            }
            setIsResuming(false);
        };

        const fail = (error: unknown) => {
            if (settled) return;
            settled = true;
            setIsResuming(false);
            if (error instanceof Error && error.name === 'AbortError') return;
            onErrorRef.current(error instanceof Error ? error : new Error(String(error)));
        };

        const onEvent = (event: MessageStreamEvent) => {
            extra.push(event);
            setOverlayEvents([...extra]);
        };

        // Do not use `stream({ follow: false })` from the browser: that
        // bounded read needs `x-eve-stream-tail-index`, and the eve channel's
        // CORS config does not expose it, so the probe throws (or the client
        // falls through to a live follow that sits open after history already
        // returned). `startIndex: -1` is a one-event tail lookup that does
        // not need that header. A boundary there means the turn is already
        // durable — catch up via the history route (the server-side bounded
        // read) instead of waiting on a live connection. No boundary means
        // the backend is still generating, so follow from the prefix.
        void (async () => {
            try {
                const latest = await readLatestStreamEvent(
                    session.stream({
                        signal: controller.signal,
                        startIndex: -1,
                        streamReconnectPolicy: { reconnect: false },
                    }),
                );
                if (settled) return;

                if (latest && isCurrentTurnBoundaryEvent(latest)) {
                    let freshEvents: readonly MessageStreamEvent[] = prefix;
                    try {
                        freshEvents = (await getSessionHistory(sessionId)).events;
                    } catch {
                        // The tail probe already proved the turn is durable.
                        // A lagging read-model must not leave the spinner up.
                    }

                    if (settled) return;
                    finish(catchUpCompletedTurnEvents(prefix, freshEvents, latest));
                    return;
                }

                const liveOutcome = await consumeUntilTurnBoundary(
                    session.stream({ signal: controller.signal, startIndex: prefix.length }),
                    onEvent,
                );
                if (settled) return;
                if (liveOutcome === 'settled') {
                    finish(extra);
                    return;
                }
                fail(new Error('Resume stream ended without a turn boundary.'));
            } catch (error) {
                fail(error);
            }
        })();

        return () => {
            settled = true;
            controller.abort();
        };
    }, [enabled, sessionId]);

    return { isResuming, overlayEvents };
}
