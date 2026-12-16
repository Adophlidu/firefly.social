const REM = 16;
const MIN_PANEL_HEIGHT = 21 * REM;
const MAX_PANEL_HEIGHT = 36 * REM;
const ROWS_AROUND_PANEL_HEIGHT = 18.875 * REM;
const SHOW_MORE_HEIGHT = 44;

/**
 * How many rows of a phone list fill the panel that the chart otherwise takes, so the list leaves no
 * gap and the account tabs stay on the first screen. The panel is `--workspace-height` in
 * PerpsResponsive.module.css.
 */
export function getFirstScreenRows(
    viewportHeight: number,
    { headerHeight, rowHeight }: { headerHeight: number; rowHeight: number },
) {
    const panelHeight = Math.min(
        MAX_PANEL_HEIGHT,
        Math.max(MIN_PANEL_HEIGHT, viewportHeight - ROWS_AROUND_PANEL_HEIGHT),
    );
    return Math.floor((panelHeight - headerHeight - SHOW_MORE_HEIGHT) / rowHeight);
}
