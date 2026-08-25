import type { ActivityKind } from '#/turnTimeline.js';

export function resolveAutoExpanded(
    defaultExpanded: boolean | undefined,
    kind: ActivityKind | 'worked',
    running: boolean,
): boolean {
    if (defaultExpanded !== undefined) return defaultExpanded;
    // Worked and think stay open only while live. A settled Worked row is the
    // archive of a finished run — collapse it so the reply can take the viewport.
    return (kind === 'worked' || kind === 'think') && running;
}

/**
 * Live think / Worked open while `running` and close when they settle. A
 * non-null `userExpanded` is a latch: collapsing then re-opening a row keeps
 * it open after settle, and closing it while live keeps it closed.
 */
export function resolveActivityRowExpanded(
    userExpanded: boolean | null,
    defaultExpanded: boolean | undefined,
    kind: ActivityKind | 'worked',
    running: boolean,
): boolean {
    return userExpanded ?? resolveAutoExpanded(defaultExpanded, kind, running);
}
