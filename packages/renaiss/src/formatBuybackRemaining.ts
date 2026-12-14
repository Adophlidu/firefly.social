const MINUTE_MS = 60_000;

/**
 * Time left on a buyback offer as `21h:30m`. Minutes are rounded up so the last minute reads
 * `0h:01m` rather than `0h:00m`; a negative duration reads `0h:00m`.
 */
export function formatBuybackRemaining(ms: number): string {
    const totalMinutes = Math.max(0, Math.ceil(ms / MINUTE_MS));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h:${String(minutes).padStart(2, '0')}m`;
}
