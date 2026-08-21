/**
 * Line-change counts for a file write, when the tool result carries them.
 * Eve's WRITE_FILE_OUTPUT_SCHEMA is only `{ existed, path }`; firefly_agent
 * (and a unified `diff` / `patch` string) may add stats on top.
 */

export interface FileDiffStat {
    readonly additions: number;
    readonly deletions: number;
}

function asRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function asNonNegInt(value: unknown): number | null {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

function parseJsonValue(value: unknown): unknown {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;

    try {
        return JSON.parse(trimmed);
    } catch {
        return value;
    }
}

function recordOf(value: unknown): Record<string, unknown> | null {
    return asRecord(parseJsonValue(value));
}

function readCount(record: Record<string, unknown> | null, keys: readonly string[]): number | null {
    if (!record) return null;

    for (const key of keys) {
        const count = asNonNegInt(record[key]);
        if (count !== null) return count;
    }

    return null;
}

function toStat(additions: number | null, deletions: number | null): FileDiffStat | null {
    const plus = additions ?? 0;
    const minus = deletions ?? 0;
    if (plus === 0 && minus === 0) return null;
    return { additions: plus, deletions: minus };
}

function countUnifiedDiff(text: string): FileDiffStat | null {
    let additions = 0;
    let deletions = 0;
    for (const line of text.split('\n')) {
        if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('@@')) continue;
        if (line.startsWith('+')) additions += 1;
        else if (line.startsWith('-')) deletions += 1;
    }

    return toStat(additions, deletions);
}

function lineCount(text: string): number {
    if (text === '') return 0;
    const parts = text.split('\n');
    return text.endsWith('\n') ? parts.length - 1 : parts.length;
}

function fromRecord(record: Record<string, unknown> | null): FileDiffStat | null {
    if (!record) return null;

    const nested = recordOf(record.diff) ?? recordOf(record.stats) ?? recordOf(record.diffStat);
    const fromNested = fromRecordFields(nested);
    if (fromNested) return fromNested;

    const fromFields = fromRecordFields(record);
    if (fromFields) return fromFields;

    const patch =
        typeof record.diff === 'string' ? record.diff : typeof record.patch === 'string' ? record.patch : null;
    return patch ? countUnifiedDiff(patch) : null;
}

function fromRecordFields(record: Record<string, unknown> | null): FileDiffStat | null {
    const additions = readCount(record, ['additions', 'added', 'linesAdded', 'plus']);
    const deletions = readCount(record, ['deletions', 'deleted', 'removed', 'linesRemoved', 'linesDeleted', 'minus']);
    if (additions === null && deletions === null) return null;
    return toStat(additions, deletions);
}

/**
 * Null when there is nothing to show: no stats, no patch, and not a brand-new
 * file whose `content` we can count as additions.
 */
export function parseFileDiff(input: unknown, output: unknown): FileDiffStat | null {
    const out = recordOf(output);
    const fromOutput = fromRecord(out);
    if (fromOutput) return fromOutput;

    if (out?.existed !== false) return null;
    const content = recordOf(input)?.content;
    return typeof content === 'string' ? toStat(lineCount(content), 0) : null;
}
