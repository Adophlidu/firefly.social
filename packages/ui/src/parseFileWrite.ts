/**
 * Display model for a `write_file` tool call: filename, highlighter language,
 * and the body as diff lines (add / delete / gap).
 *
 * Eve's WRITE_FILE_INPUT_SCHEMA is `{ filePath, content }`; output is
 * `{ existed, path }`. A unified `diff` / `patch` string (when present) is
 * preferred. Updates never dump the whole file — only changed lines.
 */

export type FileDiffLineKind = 'add' | 'delete' | 'context' | 'gap';

export interface FileDiffLine {
    readonly kind: FileDiffLineKind;
    readonly text: string;
}

export interface FileWriteView {
    readonly title: string;
    readonly path: string;
    readonly language: string;
    readonly reason: string | null;
    readonly lines: readonly FileDiffLine[];
}

const EXT_LANGUAGE: Record<string, string> = {
    bash: 'bash',
    cjs: 'javascript',
    css: 'css',
    cts: 'typescript',
    go: 'go',
    htm: 'html',
    html: 'html',
    js: 'javascript',
    json: 'json',
    jsonc: 'json',
    jsx: 'javascript',
    markdown: 'markdown',
    md: 'markdown',
    mdx: 'markdown',
    mjs: 'javascript',
    mts: 'typescript',
    py: 'python',
    pyw: 'python',
    rs: 'rust',
    scss: 'scss',
    sh: 'bash',
    sql: 'sql',
    svg: 'xml',
    ts: 'typescript',
    tsx: 'typescript',
    xml: 'xml',
    yaml: 'yaml',
    yml: 'yaml',
    zsh: 'bash',
};

function asRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function asString(value: unknown): string | null {
    return typeof value === 'string' && value.trim() !== '' ? value : null;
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

function firstLine(text: string): string {
    const nl = text.indexOf('\n');
    return (nl === -1 ? text : text.slice(0, nl)).trim();
}

function fileName(path: string): string {
    const trimmed = path.replace(/[/\\]+$/, '');
    const slash = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
    return slash === -1 ? trimmed : trimmed.slice(slash + 1);
}

function fileExtension(name: string): string {
    const dot = name.lastIndexOf('.');
    if (dot <= 0 || dot === name.length - 1) return '';
    return name.slice(dot + 1).toLowerCase();
}

/** highlight.js language id for a path; unknown types stay `plaintext`. */
export function fileHighlightLanguage(path: string): string {
    return EXT_LANGUAGE[fileExtension(fileName(path))] ?? 'plaintext';
}

function readPath(record: Record<string, unknown> | null): string | null {
    if (!record) return null;
    return asString(record.filePath) ?? asString(record.path) ?? asString(record.file_path);
}

function readContent(record: Record<string, unknown> | null): string | null {
    if (!record) return null;
    const content = record.content ?? record.contents;
    return typeof content === 'string' ? content : null;
}

function readPatch(record: Record<string, unknown> | null): string | null {
    if (!record) return null;
    if (typeof record.diff === 'string') return record.diff;
    if (typeof record.patch === 'string') return record.patch;
    return null;
}

function readDescription(record: Record<string, unknown> | null): string | null {
    if (!record) return null;
    return asString(record.description) ?? asString(record.reason);
}

const DIFF_META = /^(?:diff |index |@@|new file|deleted file|similarity |rename |\\)/;

function isDiffHeader(line: string): boolean {
    return line.startsWith('+++') || line.startsWith('---') || DIFF_META.test(line);
}

function parseUnifiedDiffLines(text: string): FileDiffLine[] | null {
    const ops: FileDiffLine[] = [];
    let pendingGap = false;

    for (const line of text.split('\n')) {
        if (isDiffHeader(line) || line.startsWith(' ')) {
            if (ops.length > 0) pendingGap = true;
            continue;
        }

        if (line.startsWith('+') || line.startsWith('-')) {
            if (pendingGap) {
                ops.push({ kind: 'gap', text: '···' });
                pendingGap = false;
            }
            ops.push({ kind: line.startsWith('+') ? 'add' : 'delete', text: line.slice(1) });
        }
    }

    if (ops.length === 0) return null;
    return compactChangedLines(ops);
}

function splitContentLines(text: string): string[] {
    if (text === '') return [];
    const parts = text.split('\n');
    if (parts.at(-1) === '') parts.pop();
    return parts;
}

function contentLines(text: string, kind: FileDiffLineKind): FileDiffLine[] {
    return splitContentLines(text).map((line) => ({ kind, text: line }));
}

const DIFF_MAX_CELLS = 1_000_000;
const RESEMBLE_PREFIX = 240;
const RESEMBLE_DICE = 0.6;
const RESEMBLE_SUBSTRING = 8;

/** Trimmed equality so indent-only changes still anchor the same row. */
function lineAnchorEqual(left: string, right: string): boolean {
    return left === right || left.trim() === right.trim();
}

function diceOverlap(left: string, right: string): number {
    if (left === right) return 1;
    if (left.length < 2 || right.length < 2) return 0;

    const count = (text: string): Map<string, number> => {
        const grams = new Map<string, number>();
        for (let index = 0; index < text.length - 1; index += 1) {
            const gram = text.slice(index, index + 2);
            grams.set(gram, (grams.get(gram) ?? 0) + 1);
        }

        return grams;
    };

    const leftGrams = count(left);
    const rightGrams = count(right);
    let overlap = 0;
    let leftSize = 0;
    let rightSize = 0;
    for (const size of leftGrams.values()) leftSize += size;

    for (const size of rightGrams.values()) rightSize += size;

    for (const [gram, size] of leftGrams) {
        overlap += Math.min(size, rightGrams.get(gram) ?? 0);
    }

    return (2 * overlap) / (leftSize + rightSize);
}

/** True when two changed rows are still the same logical line (edit / wrap / minify). */
function linesResemble(left: string, right: string): boolean {
    const a = left.trim();
    const b = right.trim();
    if (a === b) return true;
    if (a.length === 0 || b.length === 0) return false;

    const shorter = a.length <= b.length ? a : b;
    const longer = a.length <= b.length ? b : a;
    if (shorter.length >= RESEMBLE_SUBSTRING && longer.includes(shorter)) return true;
    return diceOverlap(a.slice(0, RESEMBLE_PREFIX), b.slice(0, RESEMBLE_PREFIX)) >= RESEMBLE_DICE;
}

function lcsTable(
    oldLines: readonly string[],
    newLines: readonly string[],
    equal: (left: string, right: string) => boolean,
): number[][] {
    const n = oldLines.length;
    const m = newLines.length;
    const dp: number[][] = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
    for (let i = 1; i <= n; i += 1) {
        const oldLine = oldLines[i - 1] ?? '';
        const row = dp[i];
        const prev = dp[i - 1];
        if (!row || !prev) continue;

        for (let j = 1; j <= m; j += 1) {
            row[j] = equal(oldLine, newLines[j - 1] ?? '')
                ? (prev[j - 1] ?? 0) + 1
                : Math.max(prev[j] ?? 0, row[j - 1] ?? 0);
        }
    }

    return dp;
}

function zipReplacement(deletes: readonly string[], adds: readonly string[]): FileDiffLine[] {
    const lines: FileDiffLine[] = [];
    const shared = Math.min(deletes.length, adds.length);
    for (let index = 0; index < shared; index += 1) {
        lines.push({ kind: 'delete', text: deletes[index] ?? '' }, { kind: 'add', text: adds[index] ?? '' });
    }

    for (let index = shared; index < deletes.length; index += 1) {
        lines.push({ kind: 'delete', text: deletes[index] ?? '' });
    }

    for (let index = shared; index < adds.length; index += 1) {
        lines.push({ kind: 'add', text: adds[index] ?? '' });
    }

    return lines;
}

/**
 * Pair a delete-run with the following add-run. Similar rows become adjacent
 * -/+ lines; leftover rows zip so a rewrite isn't all minuses then all pluses.
 */
function alignReplacement(oldLines: readonly string[], newLines: readonly string[]): FileDiffLine[] {
    const n = oldLines.length;
    const m = newLines.length;
    if (n === 0) return newLines.map((text) => ({ kind: 'add' as const, text }));
    if (m === 0) return oldLines.map((text) => ({ kind: 'delete' as const, text }));
    if (n * m > DIFF_MAX_CELLS) return zipReplacement(oldLines, newLines);

    const dp = lcsTable(oldLines, newLines, linesResemble);
    const steps: Array<{ kind: 'pair' | 'delete' | 'add'; oldText: string; newText: string }> = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
        const oldText = oldLines[i - 1] ?? '';
        const newText = newLines[j - 1] ?? '';
        if (i > 0 && j > 0 && linesResemble(oldText, newText)) {
            steps.push({ kind: 'pair', oldText, newText });
            i -= 1;
            j -= 1;
            continue;
        }
        const up = i > 0 ? (dp[i - 1]?.[j] ?? 0) : -1;
        const left = j > 0 ? (dp[i]?.[j - 1] ?? 0) : -1;
        if (j > 0 && (i === 0 || left >= up)) {
            steps.push({ kind: 'add', oldText: '', newText });
            j -= 1;
        } else {
            steps.push({ kind: 'delete', oldText, newText: '' });
            i -= 1;
        }
    }

    steps.reverse();

    const lines: FileDiffLine[] = [];
    let pendingDeletes: string[] = [];
    let pendingAdds: string[] = [];
    const flushPending = () => {
        if (pendingDeletes.length === 0 && pendingAdds.length === 0) return;
        lines.push(...zipReplacement(pendingDeletes, pendingAdds));
        pendingDeletes = [];
        pendingAdds = [];
    };

    for (const step of steps) {
        if (step.kind === 'pair') {
            flushPending();
            if (step.oldText === step.newText) continue;
            lines.push({ kind: 'delete', text: step.oldText }, { kind: 'add', text: step.newText });
            continue;
        }
        if (step.kind === 'delete') pendingDeletes.push(step.oldText);
        else pendingAdds.push(step.newText);
    }

    flushPending();
    return lines;
}

function compactChangedLines(ops: readonly FileDiffLine[]): FileDiffLine[] {
    const lines: FileDiffLine[] = [];
    let pendingGap = false;
    let hunkDeletes: string[] = [];
    let hunkAdds: string[] = [];

    const flushHunk = () => {
        if (hunkDeletes.length === 0 && hunkAdds.length === 0) return;
        if (pendingGap && lines.length > 0) {
            lines.push({ kind: 'gap', text: '···' });
            pendingGap = false;
        }
        lines.push(...alignReplacement(hunkDeletes, hunkAdds));
        hunkDeletes = [];
        hunkAdds = [];
    };

    for (const op of ops) {
        if (op.kind === 'gap' || op.kind === 'context') {
            flushHunk();
            if (lines.length > 0) pendingGap = true;
            continue;
        }
        if (op.kind === 'add') {
            hunkAdds.push(op.text);
            continue;
        }
        if (hunkAdds.length > 0) flushHunk();
        hunkDeletes.push(op.text);
    }

    flushHunk();
    return lines;
}

/**
 * Line-level LCS diff that keeps only added and deleted lines. Unchanged
 * runs become a single gap marker so two distant edits stay visually separate.
 * Replacement hunks are interleaved (- then +) instead of all deletes then all adds.
 */
export function diffChangedLines(before: string, after: string): FileDiffLine[] {
    const oldLines = splitContentLines(before);
    const newLines = splitContentLines(after);
    const n = oldLines.length;
    const m = newLines.length;
    if (n === 0 && m === 0) return [];
    if (n * m > DIFF_MAX_CELLS) return [];

    const dp = lcsTable(oldLines, newLines, lineAnchorEqual);
    const ops: FileDiffLine[] = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
        const oldText = oldLines[i - 1] ?? '';
        const newText = newLines[j - 1] ?? '';
        if (i > 0 && j > 0 && lineAnchorEqual(oldText, newText)) {
            ops.push({ kind: 'context', text: oldText });
            i -= 1;
            j -= 1;
            continue;
        }
        const up = i > 0 ? (dp[i - 1]?.[j] ?? 0) : -1;
        const left = j > 0 ? (dp[i]?.[j - 1] ?? 0) : -1;
        if (j > 0 && (i === 0 || left >= up)) {
            ops.push({ kind: 'add', text: newText });
            j -= 1;
        } else {
            ops.push({ kind: 'delete', text: oldText });
            i -= 1;
        }
    }

    ops.reverse();
    return compactChangedLines(ops);
}

function samePath(left: string, right: string): boolean {
    const a = left.replaceAll('\\', '/');
    const b = right.replaceAll('\\', '/');
    return a === b || a.endsWith(`/${b}`) || b.endsWith(`/${a}`);
}

export function writeTargetPath(input: unknown, output?: unknown): string | null {
    return readPath(recordOf(output)) ?? readPath(recordOf(input));
}

const LINE_NUMBER_PREFIX = /^(?:\s*\d+\||\s*\d+:)/;

function asInt(value: unknown): number | null {
    if (typeof value === 'number' && Number.isInteger(value)) return value;
    if (typeof value === 'string' && /^-?\d+$/.test(value)) return Number(value);
    return null;
}

function lineNumberOf(line: string): number | null {
    const match = /^(?:\s*)(\d+)(?:\||:)/.exec(line);
    return match ? Number(match[1]) : null;
}

/** Eve `read_file` prints `12: code` / `    12|code`; that is not the file body. */
function isNumberedReadout(text: string): boolean {
    const lines = splitContentLines(text);
    if (lines.length < 2) return false;

    let hits = 0;

    for (const line of lines) {
        if (LINE_NUMBER_PREFIX.test(line)) hits += 1;
    }

    return hits >= Math.ceil(lines.length * 0.8);
}

function stripReadFileLineNumbers(text: string): string {
    if (!isNumberedReadout(text)) return text;
    const stripped = splitContentLines(text).map((line) => line.replace(LINE_NUMBER_PREFIX, ''));
    return text.endsWith('\n') ? `${stripped.join('\n')}\n` : stripped.join('\n');
}

function numberedReadoutStartsAfterFirstLine(text: string): boolean {
    if (!isNumberedReadout(text)) return false;

    for (const line of splitContentLines(text)) {
        const n = lineNumberOf(line);
        if (n !== null) return n > 1;
    }

    return false;
}

function isPartialFileRead(input: unknown, body: string | null): boolean {
    const rec = recordOf(input);
    if (rec) {
        const offset = asInt(rec.offset ?? rec.startLine ?? rec.start_line ?? rec.from);
        if (offset !== null && offset > 1) return true;
    }
    return body !== null && numberedReadoutStartsAfterFirstLine(body);
}

function normalizePreviousContent(text: string | null): string | null {
    if (text === null) return null;
    if (numberedReadoutStartsAfterFirstLine(text)) return null;
    return stripReadFileLineNumbers(text);
}

function readFileOutputBody(output: unknown): string | null {
    const fromRecord = readContent(recordOf(output));
    if (fromRecord !== null) return fromRecord;
    return typeof output === 'string' ? output : null;
}

function contentFromFileTool(part: FileContentPart, path: string): string | null {
    if (part.type !== 'dynamic-tool') return null;
    if (part.toolName !== 'write_file' && part.toolName !== 'read_file') return null;

    const partPath = writeTargetPath(part.input, part.state === 'output-available' ? part.output : undefined);
    if (!partPath || !samePath(partPath, path)) return null;

    if (part.toolName === 'write_file') return readContent(recordOf(part.input));
    if (part.state !== 'output-available') return null;

    const raw = readFileOutputBody(part.output);
    if (raw === null || isPartialFileRead(part.input, raw)) return null;
    return stripReadFileLineNumbers(raw);
}

export interface FileContentPart {
    readonly type: string;
    readonly toolName?: string;
    readonly input?: unknown;
    readonly output?: unknown;
    readonly state?: string;
}

export interface FileContentMessage {
    readonly id: string;
    readonly parts: readonly FileContentPart[];
}

/** Last full write, or a complete read, of `path` before this part. Partial numbered reads are skipped. */
export function previousFileContent(
    messages: readonly FileContentMessage[],
    currentMessageId: string,
    beforePartIndex: number,
    path: string,
): string | null {
    if (path === '') return null;

    let last: string | null = null;
    for (const message of messages) {
        for (let index = 0; index < message.parts.length; index += 1) {
            if (message.id === currentMessageId && index >= beforePartIndex) return last;
            const part = message.parts[index];
            if (!part) continue;
            const content = contentFromFileTool(part, path);
            if (content !== null) last = content;
        }

        if (message.id === currentMessageId) return last;
    }

    return last;
}

export function fileDiffStatFromLines(lines: readonly FileDiffLine[]): { additions: number; deletions: number } | null {
    let additions = 0;
    let deletions = 0;
    for (const line of lines) {
        if (line.kind === 'add') additions += 1;
        else if (line.kind === 'delete') deletions += 1;
    }

    if (additions === 0 && deletions === 0) return null;
    return { additions, deletions };
}

function toView(
    path: string,
    incoming: Record<string, unknown> | null,
    lines: readonly FileDiffLine[],
): FileWriteView | null {
    if (lines.length === 0) return null;
    const title = fileName(path);
    const description = readDescription(incoming);
    const reason = description ? firstLine(description) : null;
    return {
        title,
        path,
        language: fileHighlightLanguage(path),
        reason: reason && reason !== title ? reason : null,
        lines,
    };
}

/**
 * Null when there is no path yet, or nothing to show in the body.
 * Updates (`existed: true`) only render changed lines — never the whole file.
 */
export function parseFileWrite(
    input: unknown,
    output: unknown,
    previousContent: string | null = null,
): FileWriteView | null {
    const incoming = recordOf(input);
    const outgoing = recordOf(output);
    const path = readPath(outgoing) ?? readPath(incoming);
    if (!path) return null;

    const patch = readPatch(outgoing) ?? readPatch(incoming);
    const fromPatch = patch ? parseUnifiedDiffLines(patch) : null;
    if (fromPatch) return toView(path, incoming, fromPatch);

    const content = readContent(incoming) ?? readContent(outgoing);
    if (content === null) return null;

    const previous = normalizePreviousContent(previousContent);
    if (outgoing?.existed !== false && previous !== null) {
        if (previous === content) return null;
        return toView(path, incoming, diffChangedLines(previous, content));
    }

    if (outgoing?.existed === true) return null;
    return toView(path, incoming, contentLines(content, 'add'));
}
