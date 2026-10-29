// Tolerates sub-pixel rounding between measured widths and the container width.
const EPSILON = 0.5;

/**
 * Groups items of the given widths into rows no wider than `maxWidth`, leaving as little empty
 * space at the end of each row as it can (best-fit decreasing). Returns the item indices per row.
 * An item wider than `maxWidth` gets a row of its own.
 */
export function packRows(widths: number[], maxWidth: number, gap: number): number[][] {
    const rows: Array<{ indices: number[]; used: number }> = [];
    const order = widths.map((_, index) => index).sort((a, b) => widths[b] - widths[a]);

    for (const index of order) {
        const width = widths[index];
        let best: (typeof rows)[number] | undefined;
        for (const row of rows) {
            const remaining = maxWidth - row.used - gap - width;
            if (remaining < -EPSILON) continue;
            if (!best || remaining < maxWidth - best.used - gap - width) best = row;
        }

        if (best) {
            best.indices.push(index);
            best.used += gap + width;
        } else {
            rows.push({ indices: [index], used: width });
        }
    }

    return rows.map((row) => row.indices);
}
