/**
 * Width of the box the dock's `position: fixed` windows lay out in; 0 on the server.
 *
 * Reads the root element's box, not `clientWidth`: with `scrollbar-gutter: stable` on `html`
 * (globals.css) and classic scrollbars, Chrome reserves the gutter for fixed elements while
 * `documentElement.clientWidth` still includes it, which pushed the attached wallet ~15px into the
 * gutter and away from the content beside it.
 */
export function readDockViewportWidth() {
    if (typeof document === 'undefined') return 0;
    return Math.floor(document.documentElement.getBoundingClientRect().width);
}
