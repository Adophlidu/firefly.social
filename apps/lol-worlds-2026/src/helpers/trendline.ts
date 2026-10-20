/**
 * Decorative leaderboard TREND sparkline. The leaderboard API exposes no
 * time-series, so the line is a deterministic pseudo-random walk (seeded by
 * the entry id) whose overall slope follows the sign of pnlPercent — same
 * entry, same line, stable across the 30s auto-refresh refetches.
 */

const WIDTH = 80;
const HEIGHT = 24;
const ANCHORS = 7;

/** Same seeded PRNG as services/points/mock.ts. */
function seededRandom(seed: number): () => number {
    let state = seed % 2147483647;
    if (state <= 0) state += 2147483646;
    return () => {
        state = (state * 16807) % 2147483647;
        return (state - 1) / 2147483646;
    };
}

const round = (value: number): number => Math.round(value * 100) / 100;

/** Catmull-Rom spline through the anchors, emitted as cubic Bézier segments. */
function smoothPath(points: Array<{ x: number; y: number }>): string {
    const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];

    let d = `M ${round(points[0].x)} ${round(points[0].y)}`;

    for (let i = 0; i < points.length - 1; i += 1) {
        const p0 = at(i - 1);
        const p1 = at(i);
        const p2 = at(i + 1);
        const p3 = at(i + 2);
        d += ` C ${round(p1.x + (p2.x - p0.x) / 6)} ${round(p1.y + (p2.y - p0.y) / 6)}, ${round(p2.x - (p3.x - p1.x) / 6)} ${round(
            p2.y - (p3.y - p1.y) / 6,
        )}, ${round(p2.x)} ${round(p2.y)}`;
    }

    return d;
}

export function trendlinePath(seed: number, ascending: boolean): string {
    const random = seededRandom(seed * 31 + 5);
    const startY = ascending ? HEIGHT * 0.72 : HEIGHT * 0.28;
    const endY = ascending ? HEIGHT * 0.28 : HEIGHT * 0.72;
    const points: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < ANCHORS; i += 1) {
        const t = i / (ANCHORS - 1);
        const baseline = startY + (endY - startY) * t;
        // Jitter fades out at both ends so the walk stays inside the box.
        const jitter = HEIGHT * 0.22 * Math.sin(Math.PI * t);
        points.push({ x: t * WIDTH, y: Math.min(HEIGHT - 1, Math.max(1, baseline + (random() * 2 - 1) * jitter)) });
    }

    return smoothPath(points);
}
