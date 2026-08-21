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
        setOverlayEvents([]);
        setIsResuming(true);

        void consumeUntilTurnBoundary(
            session.stream({ signal: controller.signal, startIndex: prefix.length }),
            (event) => {
                extra.push(event);
                setOverlayEvents([...extra]);
            },
        )
            .then(() => {
                if (controller.signal.aborted) return;
                if (extra.length > 0) {
                    onSettledRef.current(extra);
                    return;
                }
                setIsResuming(false);
            })
            .catch((error: unknown) => {
                if (controller.signal.aborted) return;
                setIsResuming(false);
                if (error instanceof Error && error.name === 'AbortError') return;
                onErrorRef.current(error instanceof Error ? error : new Error(String(error)));
            });

        return () => controller.abort();
    }, [enabled, sessionId]);

    return { isResuming, overlayEvents };
}
