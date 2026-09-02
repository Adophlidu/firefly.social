/**
 * Renders a DM unread count for a badge: anything past 99 collapses to `99+` so the badge keeps
 * its width. Shared because both the web sidebar badge and the standalone DM app's conversation
 * list render the same badge and must agree on the cutoff.
 */
export function formatDmUnreadCount(count: number) {
    return count > 99 ? '99+' : count.toString();
}
