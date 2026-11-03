/**
 * Streamed output arrives one provider chunk per event. eve allows adjacent
 * deltas with the same type, coordinates and tool `callId` to be coalesced
 * without changing the text or the event order, and the agent's
 * `/history?compact=1` does exactly that. This is the same merge for events
 * that streamed in after the history was loaded, so a cached thread stays small.
 */

const DELTA_FIELDS: Readonly<Record<string, string>> = {
    'reasoning.appended': 'reasoningDelta',
    'message.appended': 'messageDelta',
    'action.input.appended': 'inputTextDelta',
};

interface DeltaEvent {
    type: string;
    data: Record<string, unknown>;
    meta?: { deliveryIds?: unknown };
}

function deltaFieldOf(event: unknown): string | null {
    if (typeof event !== 'object' || event === null) return null;
    const { type, data } = event as { type?: unknown; data?: unknown };
    if (typeof type !== 'string' || typeof data !== 'object' || data === null) return null;
    const field = DELTA_FIELDS[type];
    return field && typeof (data as Record<string, unknown>)[field] === 'string' ? field : null;
}

/** Everything but the delta text: two events merge only when this matches. */
function coordinates(event: DeltaEvent, field: string): string {
    const { [field]: _delta, ...rest } = event.data;
    return JSON.stringify([event.type, rest, event.meta?.deliveryIds ?? null]);
}

/**
 * Merges each run of adjacent delta events that share type, coordinates and
 * owning delivery into its first event. Other events pass through, and the
 * input is never mutated.
 */
export function compactDeltas<T>(events: readonly T[]): T[] {
    const out: unknown[] = [];
    let runKey: string | null = null;

    for (const event of events) {
        const field = deltaFieldOf(event);
        if (!field) {
            out.push(event);
            runKey = null;
            continue;
        }

        const delta = event as unknown as DeltaEvent;
        const key = coordinates(delta, field);
        const last = out.at(-1) as DeltaEvent | undefined;
        if (runKey === key && last) {
            last.data[field] = `${last.data[field] as string}${delta.data[field] as string}`;
            continue;
        }

        out.push({ ...delta, data: { ...delta.data } });
        runKey = key;
    }

    return out as T[];
}
