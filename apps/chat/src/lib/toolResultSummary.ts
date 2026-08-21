import { plural, t } from '@lingui/core/macro';

import { parseBashResult } from '#/lib/parseBashResult.js';

/**
 * One-line detail for the tool-call row, derived from each tool's input/output
 * schema rather than a JSON dump. Unknown tools fall back to a few well-known
 * field names (query, url, path, …) and never stringify the payload.
 */

function asRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function asString(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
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

function unwrap(value: unknown): unknown {
    return parseJsonValue(value);
}

function recordOf(value: unknown): Record<string, unknown> | null {
    return asRecord(unwrap(value));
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

function readPath(record: Record<string, unknown> | null): string | null {
    if (!record) return null;
    return asString(record.filePath) ?? asString(record.path) ?? asString(record.file_path);
}

function hostFromUrl(url: string): string {
    try {
        return new URL(url).hostname;
    } catch {
        return url;
    }
}

function countOf(value: unknown, keys: readonly string[]): number | null {
    if (Array.isArray(value)) return value.length;
    const record = recordOf(value);
    if (!record) return null;

    for (const key of keys) {
        const field = record[key];
        if (Array.isArray(field)) return field.length;
        const nested = asNumber(field);
        if (nested !== null) return nested;
    }

    return null;
}

function pickString(record: Record<string, unknown> | null, keys: readonly string[]): string | null {
    if (!record) return null;

    for (const key of keys) {
        const value = asString(record[key]);
        if (value) return firstLine(value);
    }

    return null;
}

const IDENTITY_KEYS = [
    'query',
    'q',
    'url',
    'path',
    'filePath',
    'name',
    'command',
    'pattern',
    'address',
    'symbol',
    'handle',
    'title',
    'instId',
    'inst_id',
    'txHash',
    'txhash',
    'hash',
] as const;

const LIST_KEYS = ['list', 'results', 'items', 'data', 'wallets', 'transactions', 'matches'] as const;

function summarizeBash(input: unknown, _output: unknown): string | null {
    return parseBashResult(input, undefined)?.command ?? null;
}

function summarizeReadFile(input: unknown, output: unknown): string | null {
    const out = recordOf(output);
    const path = readPath(out) ?? readPath(recordOf(input));
    return path ? fileName(path) : null;
}

function summarizeWriteFile(input: unknown, output: unknown): string | null {
    const out = recordOf(output);
    const path = readPath(out) ?? readPath(recordOf(input));
    if (!path) return null;
    const name = fileName(path);
    if (out?.existed === false) return t`Created ${name}`;
    if (out?.existed === true) return t`Updated ${name}`;
    return name;
}

function summarizeGrep(input: unknown, output: unknown): string | null {
    const pattern = pickString(recordOf(input), ['pattern']);
    const matchCount = asNumber(recordOf(output)?.matchCount);
    if (pattern && matchCount !== null) {
        return plural(matchCount, {
            one: `# match for ${pattern}`,
            other: `# matches for ${pattern}`,
        });
    }
    return pattern ?? (matchCount !== null ? String(matchCount) : null);
}

function summarizeGlob(input: unknown, output: unknown): string | null {
    const pattern = pickString(recordOf(input), ['pattern']);
    const count = asNumber(recordOf(output)?.count);
    if (pattern && count !== null) {
        return plural(count, {
            one: `# file for ${pattern}`,
            other: `# files for ${pattern}`,
        });
    }
    return pattern ?? (count !== null ? String(count) : null);
}

function summarizeWebFetch(input: unknown, output: unknown): string | null {
    const url = pickString(recordOf(output), ['url']) ?? pickString(recordOf(input), ['url']);
    return url ? hostFromUrl(url) : null;
}

function summarizeWebSearch(input: unknown, output: unknown): string | null {
    const query = pickString(recordOf(input), ['query', 'q', 'search_term']);
    const results = countOf(output, LIST_KEYS);
    if (query && results !== null) {
        return plural(results, {
            one: `# result for ${query}`,
            other: `# results for ${query}`,
        });
    }
    return query;
}

function summarizeTodo(_input: unknown, output: unknown): string | null {
    const counts = recordOf(recordOf(output)?.counts);
    const total = asNumber(counts?.total);
    const completed = asNumber(counts?.completed);
    if (total !== null && completed !== null) {
        if (total === 0) return t`Empty list`;
        return t`${completed} of ${total} done`;
    }
    return null;
}

function summarizeLoadSkill(input: unknown, _output: unknown): string | null {
    return pickString(recordOf(input), ['name', 'skill', 'id']);
}

function summarizeSandboxPreview(_input: unknown, output: unknown): string | null {
    const url = asString(unwrap(output)) ?? pickString(recordOf(output), ['url']);
    return url && /^https?:\/\//.test(url) ? hostFromUrl(url) : null;
}

function summarizeSearchIdentity(input: unknown, output: unknown): string | null {
    const n = countOf(output, ['list', ...LIST_KEYS]);
    if (n !== null) {
        return plural(n, { one: '# identity', other: '# identities' });
    }
    return pickString(recordOf(input), ['query', 'q']);
}

function summarizeWalletList(_input: unknown, output: unknown): string | null {
    const n = countOf(output, ['wallets', ...LIST_KEYS]);
    if (n === null) return null;
    return plural(n, { one: '# wallet', other: '# wallets' });
}

function summarizeWalletTransactions(_input: unknown, output: unknown): string | null {
    const n = countOf(output, ['transactions', ...LIST_KEYS]);
    if (n === null) return null;
    return plural(n, { one: '# transaction', other: '# transactions' });
}

function summarizeSocial(input: unknown, output: unknown): string | null {
    const n = countOf(output, LIST_KEYS);
    const label =
        pickString(recordOf(input), ['handle', 'username', 'fid', 'query', 'q', 'url', 'address']) ??
        pickString(recordOf(output), ['handle', 'username', 'name', 'title']);
    if (label && n !== null) {
        return plural(n, {
            one: `# result for ${label}`,
            other: `# results for ${label}`,
        });
    }
    return label ?? (n !== null ? String(n) : null);
}

function summarizeEtherscan(input: unknown, output: unknown): string | null {
    const record = recordOf(input);
    const operation = pickString(record, ['operation']);
    if (operation) return operation;

    const nested = recordOf(record?.params);
    const action = pickString(record, ['action', 'method']) ?? pickString(nested, ['action', 'method']);
    const moduleName = pickString(record, ['module']) ?? pickString(nested, ['module']);
    if (action && moduleName) return `${moduleName}.${action}`;
    if (action) return action;
    return summarizeGeneric(input, output);
}

function summarizeOkx(input: unknown, output: unknown): string | null {
    const record = recordOf(input);
    const operation = pickString(record, ['operation']);
    if (operation) return operation;
    return (
        pickString(record, ['instId', 'inst_id', 'symbol', 'pair', 'query']) ??
        pickString(recordOf(output), ['instId', 'inst_id', 'symbol']) ??
        summarizeGeneric(input, output)
    );
}

function summarizeGeneric(input: unknown, output: unknown): string | null {
    const out = unwrap(output);
    if (typeof out === 'string') {
        const trimmed = out.trim();
        if (trimmed !== '' && !trimmed.startsWith('{') && !trimmed.startsWith('[')) {
            return firstLine(trimmed);
        }
    }

    const n = countOf(out, LIST_KEYS);
    const label = pickString(recordOf(out), IDENTITY_KEYS) ?? pickString(recordOf(input), IDENTITY_KEYS);
    if (label && n !== null) {
        return plural(n, {
            one: `# result for ${label}`,
            other: `# results for ${label}`,
        });
    }
    if (n !== null) {
        return plural(n, { one: '# result', other: '# results' });
    }
    return label;
}

const SUMMARIZERS: Record<string, (input: unknown, output: unknown) => string | null> = {
    bash: summarizeBash,
    read_file: summarizeReadFile,
    write_file: summarizeWriteFile,
    grep: summarizeGrep,
    glob: summarizeGlob,
    web_fetch: summarizeWebFetch,
    web_search: summarizeWebSearch,
    todo: summarizeTodo,
    load_skill: summarizeLoadSkill,
    sandbox_preview: summarizeSandboxPreview,
    search_identity: summarizeSearchIdentity,
    etherscan_request: summarizeEtherscan,
    firefly_wallet_list: summarizeWalletList,
    firefly_wallet_transactions: summarizeWalletTransactions,
};

export function summarizeToolResult(toolName: string, input: unknown, output: unknown): string | null {
    const specific = SUMMARIZERS[toolName];
    if (specific) return specific(input, output);
    if (toolName.startsWith('farcaster_') || toolName.startsWith('lens_') || toolName.startsWith('twitter_')) {
        return summarizeSocial(input, output);
    }
    if (toolName.startsWith('okx_')) return summarizeOkx(input, output);
    return summarizeGeneric(input, output);
}
