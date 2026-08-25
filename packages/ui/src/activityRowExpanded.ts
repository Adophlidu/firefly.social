import type { ActivityKind } from '#/turnTimeline.js';

export function resolveAutoExpanded(
    defaultExpanded: boolean | undefined,
    kind: ActivityKind | 'worked',
    running: boolean,
): boolean {
    if (defaultExpanded !== undefined) return defaultExpanded;
    return kind === 'worked' || (kind === 'think' && running);
}

/**
 * Live think opens while `running` and closes when it settles. A non-null
 * `userExpanded` is a latch: collapsing then re-opening a think row keeps it
 * open after settle, and closing it while live keeps it closed.
 */
export function resolveActivityRowExpanded(
    userExpanded: boolean | null,
    defaultExpanded: boolean | undefined,
    kind: ActivityKind | 'worked',
    running: boolean,
): boolean {
    return userExpanded ?? resolveAutoExpanded(defaultExpanded, kind, running);
}
