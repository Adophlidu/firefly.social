import { createContext } from 'react';

/** At most this many cards of one reply are shown, the cap the markdown format's splitter applies. */
export const MAX_OPENUI_CARDS_PER_REPLY = 4;

/** A skipped optional argument arrives as `null`; the card parsers expect the key to be absent. */
export function withoutNulls(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(withoutNulls);
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(
        Object.entries(value)
            .filter(([, entry]) => entry !== null && entry !== undefined)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
            .map(([key, entry]) => [key, withoutNulls(entry)]),
    );
}

/** Identifies a card by what it shows, so the same card is recognised in a parse result and at render. */
export function openUiCardKey(toolName: string, payload: unknown): string {
    return `${toolName} ${JSON.stringify(withoutNulls(payload))}`;
}

/**
 * The cards a block may show, by {@link openUiCardKey}. `null` means no limit
 * has been worked out, and every card shows.
 */
export const OpenUiCardBudgetContext = createContext<ReadonlySet<string> | null>(null);

/** True under a layout `Card`: an entity card there would be a card inside a card, so it is not drawn. */
export const InsideLayoutCardContext = createContext(false);
