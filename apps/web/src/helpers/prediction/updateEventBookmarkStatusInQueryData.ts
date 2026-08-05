function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isPredictionEvent(value: Record<string, unknown>, eventId: string) {
    return value.id === eventId && Array.isArray(value.markets);
}

/** Updates an event wherever it is nested in a prediction query while preserving structural sharing. */
export function updateEventBookmarkStatusInQueryData<T>(data: T, eventId: string, hasBookmarked: boolean): T {
    function update(value: unknown): unknown {
        if (Array.isArray(value)) {
            let changed = false;
            const next = value.map((item) => {
                const updated = update(item);
                changed ||= updated !== item;
                return updated;
            });
            return changed ? next : value;
        }

        if (!isRecord(value)) return value;
        if (isPredictionEvent(value, eventId)) {
            if (value.has_bookmarked === hasBookmarked) return value;
            return { ...value, has_bookmarked: hasBookmarked };
        }

        let changed = false;
        const entries = Object.entries(value).map(([key, item]) => {
            const updated = update(item);
            changed ||= updated !== item;
            return [key, updated] as const;
        });
        return changed ? Object.fromEntries(entries) : value;
    }

    return update(data) as T;
}
