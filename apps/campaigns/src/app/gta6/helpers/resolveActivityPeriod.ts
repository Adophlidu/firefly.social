export interface ActivityPeriod {
    /** Start of the activity, in epoch milliseconds. */
    startTime: number;
    /** End of the activity, in epoch milliseconds. */
    endTime: number;
}

/**
 * The period an activity runs for, read from its backend configuration.
 *
 * Falls back as a whole when the activity is missing or its times do not form a
 * valid period, so a page never mixes a configured start with a hardcoded end.
 */
export function resolveActivityPeriod(
    activity: { start_time: string; end_time: string } | null | undefined,
    fallback: ActivityPeriod,
): ActivityPeriod {
    if (!activity) return fallback;

    const startTime = new Date(activity.start_time).getTime();
    const endTime = new Date(activity.end_time).getTime();
    if (Number.isNaN(startTime) || Number.isNaN(endTime) || endTime <= startTime) return fallback;

    return { startTime, endTime };
}
