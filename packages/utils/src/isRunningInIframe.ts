import { bom } from '#/bom.js';

export function isRunningInIframe(): boolean {
    const w = bom.window;
    return w !== null && w !== w.top;
}
