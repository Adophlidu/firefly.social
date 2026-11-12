export type ScrollDirection = 'up' | 'down';

/**
 * The scroll direction after moving from `anchorY` to `nextY`. A move shorter than `threshold`
 * keeps `current`, so touch jitter does not flicker the chrome; at the top it is always `up`.
 */
export function resolveScrollDirection(
    current: ScrollDirection,
    anchorY: number,
    nextY: number,
    threshold: number,
): ScrollDirection {
    if (nextY <= 0) return 'up';
    const delta = nextY - anchorY;
    if (Math.abs(delta) < threshold) return current;
    return delta > 0 ? 'down' : 'up';
}
