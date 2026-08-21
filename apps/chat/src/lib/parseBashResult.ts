/**
 * Eve's framework `bash` tool (BASH_INPUT_SCHEMA / BASH_OUTPUT_SCHEMA):
 * `{ command }` in, `{ exitCode, stderr, stdout, truncated }` out.
 * The client also sees a bare stdout string when a projection unwraps the object.
 */

export interface BashResultView {
    readonly command: string;
    readonly stdout: string;
    readonly stderr: string;
    readonly exitCode: number | null;
    readonly truncated: boolean;
}

function asRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function asString(value: unknown): string | null {
    return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function asNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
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

function readCommand(input: unknown): string | null {
    return asString(asRecord(parseJsonValue(input))?.command)?.trim() ?? null;
}

function readOutputFields(output: unknown): Pick<BashResultView, 'stdout' | 'stderr' | 'exitCode' | 'truncated'> {
    if (output === undefined || output === null) {
        return { stdout: '', stderr: '', exitCode: null, truncated: false };
    }

    const unwrapped = parseJsonValue(output);
    if (typeof unwrapped === 'string') {
        return { stdout: unwrapped, stderr: '', exitCode: null, truncated: false };
    }

    const record = asRecord(unwrapped);
    if (!record) {
        return { stdout: '', stderr: '', exitCode: null, truncated: false };
    }

    return {
        stdout: typeof record.stdout === 'string' ? record.stdout : '',
        stderr: typeof record.stderr === 'string' ? record.stderr : '',
        exitCode: asNumber(record.exitCode) ?? asNumber(record.exit_code),
        truncated: record.truncated === true,
    };
}

/** Null when the call has no command yet (empty streaming args). */
export function parseBashResult(input: unknown, output: unknown): BashResultView | null {
    const command = readCommand(input);
    if (!command) return null;
    return { command, ...readOutputFields(output) };
}
