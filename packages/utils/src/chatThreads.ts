/** The fields of an agent thread row that tell which thread it continues. */
export interface ChatThreadLink {
    readonly sessionId: string;
    readonly continuedFrom?: string | null;
}

/**
 * A conversation that outlived its eve session goes on in a new thread, and
 * the agent lists both. The newest stands for all of them: rows another row
 * here continues are left out.
 */
export function hideContinuedThreads<T extends ChatThreadLink>(rows: readonly T[]): T[] {
    const continued = new Set(rows.map((row) => row.continuedFrom));
    return rows.filter((row) => !continued.has(row.sessionId));
}

/** `sessionId` and the threads it goes back to, newest first, as far as `rows` tells. */
export function getKnownThreadChain(sessionId: string, rows: readonly ChatThreadLink[]): string[] {
    const continuedFrom = new Map(rows.map((row) => [row.sessionId, row.continuedFrom]));
    const chain = [sessionId];
    for (let next = continuedFrom.get(sessionId); next && !chain.includes(next); next = continuedFrom.get(next)) {
        chain.push(next);
    }

    return chain;
}

/**
 * The whole chain, so deleting or archiving a conversation reaches its hidden
 * threads too. `loadRow` reads a row `rows` does not hold; when it fails, the
 * chain ends there.
 */
export async function resolveThreadChain(
    sessionId: string,
    rows: readonly ChatThreadLink[],
    loadRow: (sessionId: string) => Promise<ChatThreadLink>,
): Promise<string[]> {
    const known = new Map(rows.map((row) => [row.sessionId, row]));
    const chain: string[] = [];
    let next: string | null | undefined = sessionId;
    while (next && !chain.includes(next)) {
        chain.push(next);
        const row: ChatThreadLink | undefined = known.get(next) ?? (await loadRow(next).catch(() => undefined));
        next = row?.continuedFrom;
    }

    return chain;
}
