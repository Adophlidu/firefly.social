/**
 * Eve's framework `bash` tool (BASH_INPUT_SCHEMA / BASH_OUTPUT_SCHEMA):
 * `{ command }` in, `{ exitCode, stderr, stdout, truncated }` out.
 * The client also sees a bare stdout string when a projection unwraps the object.
 * Extra `title` / `description` / `reason` keys become the subtitle when present;
 * the panel title is the full command.
 */

export type BashHighlightLanguage = 'bash' | 'python' | 'javascript';

export interface BashResultView {
    readonly command: string;
    /** Panel title: the full command. */
    readonly title: string;
    /** Syntax highlighter to use for the invoked statement. */
    readonly language: BashHighlightLanguage;
    /** Extra blurb when the tool sent both a `title` and a distinct `description`. */
    readonly reason: string | null;
    readonly stdout: string;
    readonly stderr: string;
    readonly exitCode: number | null;
    readonly truncated: boolean;
}

const WRAPPER_COMMANDS = new Set(['sudo', 'doas', 'nice', 'nohup', 'time', 'env', 'command', 'builtin', 'exec']);

/** Well-known binaries shown as a proper name instead of `python3` / `git`. */
const COMMAND_DISPLAY_NAMES: Record<string, string> = {
    python: 'Python',
    node: 'Node',
    bun: 'Bun',
    deno: 'Deno',
    ruby: 'Ruby',
    perl: 'Perl',
    php: 'PHP',
    go: 'Go',
    rustc: 'Rust',
    rust: 'Rust',
    java: 'Java',
    git: 'Git',
    docker: 'Docker',
    cargo: 'Cargo',
    bash: 'Bash',
    zsh: 'Zsh',
    fish: 'Fish',
};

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

function firstLine(text: string): string {
    const nl = text.indexOf('\n');
    return (nl === -1 ? text : text.slice(0, nl)).trim();
}

function fileName(path: string): string {
    const slash = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'));
    return slash === -1 ? path : path.slice(slash + 1);
}

function inputRecord(input: unknown): Record<string, unknown> | null {
    return asRecord(parseJsonValue(input));
}

function readCommand(input: unknown): string | null {
    return asString(inputRecord(input)?.command)?.trim() ?? null;
}

function readDescription(input: unknown): string | null {
    const record = inputRecord(input);
    if (!record) return null;
    return asString(record.description) ?? asString(record.reason);
}

function readInputTitle(input: unknown): string | null {
    return asString(inputRecord(input)?.title);
}

function displayCommandName(bin: string): string {
    const lower = bin.toLowerCase();
    const mapped = COMMAND_DISPLAY_NAMES[lower];
    if (mapped) return mapped;

    const stripped = lower.replace(/[-_.]?\d+(?:\.\d+)*$/, '');
    if (stripped && stripped !== lower) {
        const mappedStripped = COMMAND_DISPLAY_NAMES[stripped];
        if (mappedStripped) return mappedStripped;
    }

    return bin;
}

/**
 * Human name of the program being run (`python3 - <<'PY'` → `Python`),
 * skipping env assignments (`FOO=1`) and wrappers (`sudo`, `env`, …).
 */
export function bashCommandTitle(command: string): string {
    const tokens = firstLine(command).split(/\s+/).filter(Boolean);
    let index = 0;

    while (index < tokens.length) {
        const token = tokens[index];
        if (!token) break;

        if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(token)) {
            index += 1;
            continue;
        }

        const name = fileName(token);
        if (WRAPPER_COMMANDS.has(name)) {
            index += 1;

            while (index < tokens.length && tokens[index]?.startsWith('-')) index += 1;

            continue;
        }

        return displayCommandName(name || token);
    }

    return displayCommandName(fileName(tokens[0] ?? 'bash') || 'bash');
}

const LANGUAGE_BY_TITLE: Record<string, BashHighlightLanguage> = {
    Python: 'python',
    Node: 'javascript',
};

/** Highlighter language for the invoked statement (`python3` → `python`). */
export function bashCommandLanguage(title: string): BashHighlightLanguage {
    return LANGUAGE_BY_TITLE[title] ?? 'bash';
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

    const programName = bashCommandTitle(command);
    const inputTitle = readInputTitle(input);
    const description = readDescription(input);
    const reason = firstLine(description ?? inputTitle ?? '');

    return {
        command,
        title: command,
        language: bashCommandLanguage(programName),
        reason: reason && reason !== command ? reason : null,
        ...readOutputFields(output),
    };
}
