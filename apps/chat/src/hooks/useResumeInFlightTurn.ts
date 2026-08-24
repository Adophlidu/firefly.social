import { Client, type MessageStreamEvent } from 'eve/client';
import { useEffect, useRef, useState } from 'react';

import { EVE_HOST } from '#/constants.js';
import { getAuthHeaders } from '#/lib/auth.js';
import { consumeUntilTurnBoundary, shouldResumeInFlightTurn } from '#/lib/resumeInFlightTurn.js';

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

        // `follow: false` is a bounded read: one round trip to whatever's
        // already durable, instead of a live connection that has nothing left
        // to push if the turn already finished before this reattach opened.
        // The server durably records completion before a client can ever see
        // silence, so a boundary here means the turn is truly done, and its
        // absence means it's truly still running — no timeout guesswork.
        void consumeUntilTurnBoundary(
            session.stream({ signal: controller.signal, startIndex: prefix.length, follow: false }),
            onEvent,
        )
            .then((outcome) => {
                if (settled) return;
                if (outcome === 'settled') {
                    finish(extra);
                    return;
                }
                // No boundary in the durable tail: genuinely still generating.
                // Follow the live stream from where the bounded read left off.
                void consumeUntilTurnBoundary(
                    session.stream({ signal: controller.signal, startIndex: prefix.length + extra.length }),
                    onEvent,
                )
                    .then((liveOutcome) => {
                        if (settled) return;
                        if (liveOutcome === 'settled') {
                            finish(extra);
                            return;
                        }
                        // The live follower's reconnect budget ran out without a
                        // boundary event — do not silently treat the turn as done.
                        fail(new Error('Resume stream ended without a turn boundary.'));
                    })
                    .catch(fail);
            })
            .catch(fail);

        return () => {
            settled = true;
            controller.abort();
        };
    }, [enabled, sessionId]);

    return { isResuming, overlayEvents };
}
