/** One horizontal run of same-coloured pixels in a pixel-art sprite, in grid cells. */
export interface PixelRun {
    x: number;
    y: number;
    width: number;
    /** The sprite character the run was drawn with: the caller maps it to a colour. */
    ink: string;
}

/**
 * Turns a pixel-art sprite drawn as rows of characters ('.' or ' ' is empty, any other character
 * is a colour) into horizontal runs, so a 30x30 drawing becomes a few dozen rects instead of
 * hundreds. `left` and `top` offset the sprite on the caller's grid.
 */
export function toPixelRuns(rows: readonly string[], left = 0, top = 0): PixelRun[] {
    const runs: PixelRun[] = [];
    rows.forEach((row, y) => {
        let x = 0;
        while (x < row.length) {
            const ink = row[x];
            let end = x + 1;
            while (end < row.length && row[end] === ink) end += 1;
            if (ink !== '.' && ink !== ' ') runs.push({ x: left + x, y: top + y, width: end - x, ink });
            x = end;
        }
    });
    return runs;
}
