import { AbortError } from '#/error.js';
import { isNetworkError } from '#/isNetworkError.js';

export function getDetailedErrorMessage(error: unknown) {
    if (!(error instanceof Error)) return `${error}`;
    // Network errors surface the browser's raw `TypeError` (e.g. "Failed to
    // fetch") verbatim, which is meaningless. Replace it with a readable
    // message. Like the raw stacks returned for other errors, this is technical
    // detail (not localized). Aborts are excluded: they are cancellations, not
    // network failures, and fall through to the raw-stack branch.
    // The raw error goes on a second line because the tracker fingerprints the
    // first non-blank detail line, and raw messages vary per occurrence.
    if (!AbortError.is(error) && isNetworkError(error)) {
        return [
            'Network error — the request could not reach the server. Check your connection and try again.',
            `(${error.name}: ${error.message})`,
        ].join('\n');
    }
    const lines = error.stack ? [error.stack] : [error.message];
    lines.push('');
    return lines.join('\n').trim();
}
