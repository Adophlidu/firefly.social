import type { ActivityListItem } from '#/providers/types/Firefly.js';

/**
 * Whether an activity's offline deadline has passed. `offline_time` is the
 * admin-configured moment the event stops being enterable (leaderboard and
 * rewards stay visible between end_time and offline_time); rows configured
 * before the field existed fall back to end_time. Unparseable dates fail open
 * (stay accessible) — never lock users out of a misconfigured event.
 */
export function isActivityOfflineExpired(
    activity: Pick<ActivityListItem, 'end_time' | 'offline_time'>,
    now = Date.now(),
): boolean {
    const deadline = new Date(activity.offline_time ?? activity.end_time).getTime();
    if (Number.isNaN(deadline)) return false;
    return deadline <= now;
}
