/**
 * Drops X-axis ticks whose labels would collide.
 *
 * Walks ticks left to right and keeps a tick only when it sits at least
 * `minGap` pixels after the last kept one and its label differs from it.
 * A short data window (e.g. the last minutes of trading on an ended event)
 * makes d3 pick per-minute ticks, and a date format repeats the same label
 * for every tick inside one day.
 */
export function thinAxisTicks<T>(
    ticks: readonly T[],
    position: (tick: T) => number,
    label: (tick: T) => string,
    minGap: number,
): T[] {
    const kept: T[] = [];
    let lastX = -Infinity;
    let lastLabel: string | null = null;

    for (const tick of ticks) {
        const x = position(tick);
        const text = label(tick);
        if (x - lastX < minGap || text === lastLabel) continue;
        kept.push(tick);
        lastX = x;
        lastLabel = text;
    }

    return kept;
}
