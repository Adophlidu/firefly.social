/**
 * ↑/↓ recall of earlier input in a composer, shell style. `history` is newest first.
 * `index` is the entry on screen, or null while the person is not browsing history.
 */
export interface ComposerHistoryStep {
    index: number | null;
    value: string;
}

/**
 * The next entry for an arrow key, or null to leave the key alone (normal caret movement).
 * Browsing starts only from an empty composer and stays on only while the text is still the
 * recalled entry: once the person edits it, the arrows move the caret again.
 */
export function stepComposerHistory(
    history: readonly string[],
    index: number | null,
    value: string,
    direction: 'up' | 'down',
): ComposerHistoryStep | null {
    const browsing = index !== null && history[index] === value;
    if (!browsing) {
        if (direction === 'down' || value !== '' || history.length === 0) return null;
        return { index: 0, value: history[0] };
    }

    if (direction === 'up') {
        // On the oldest entry ↑ stays put rather than moving the caret to the start.
        const next = Math.min(index + 1, history.length - 1);
        return { index: next, value: history[next] };
    }

    // Past the newest entry the composer goes back to empty, where browsing started.
    if (index === 0) return { index: null, value: '' };
    return { index: index - 1, value: history[index - 1] };
}
