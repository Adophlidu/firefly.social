import type { ChatMessagePart } from '#/chatToolTypes.js';
import { remoteImageUrl } from '#/markdownSafeUrl.js';

/**
 * DeepSeek-style search citations: private-use tokens that name a result
 * from an earlier `web_search` call (`turn0search0`, `turn1news2`, …).
 */

const CITE_OPEN = '\uE200';
const CITE_SEP = '\uE202';
const CITE_CLOSE = '\uE201';
const CITE_TOKEN = new RegExp(
    `${CITE_OPEN}cite((?:${CITE_SEP}[^${CITE_OPEN}${CITE_CLOSE}${CITE_SEP}]*)*)${CITE_CLOSE}`,
    'g',
);
const CITE_REF = /^turn(\d+)([a-z]+)(\d+)$/i;
const SEARCH_KINDS = new Set(['search', 'news', 'scholar', 'webpage', 'web']);
const RESULT_LIST_KEYS = ['results', 'organic', 'items', 'list', 'data', 'matches'] as const;

export interface SearchCitationSource {
    readonly url: string;
    readonly title: string;
    readonly description?: string;
}

export interface SearchCitations {
    readonly text: string;
    readonly citations: readonly SearchCitationSource[];
}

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

function pickString(record: Record<string, unknown> | null, keys: readonly string[]): string | null {
    if (!record) return null;

    for (const key of keys) {
        const value = asString(record[key]);
        if (value) return firstLine(value);
    }

    return null;
}

function hostnameOf(url: string): string {
    try {
        return new URL(url).hostname || url;
    } catch {
        return url;
    }
}

function httpUrl(value: string | null): string | null {
    if (!value) return null;
    return remoteImageUrl(value) ?? null;
}

function parseSearchSource(item: unknown): SearchCitationSource | null {
    if (typeof item === 'string') {
        const url = httpUrl(item);
        return url ? { url, title: hostnameOf(url) } : null;
    }
    const record = asRecord(parseJsonValue(item));
    const url = httpUrl(
        pickString(record, ['url', 'link', 'href', 'uri']) ??
            pickString(asRecord(record?.source), ['url', 'link', 'href']),
    );
    if (!url) return null;
    const title = pickString(record, ['title', 'name', 'headline']) ?? hostnameOf(url);
    const description = pickString(record, ['snippet', 'description', 'summary', 'content']) ?? undefined;
    return description ? { url, title, description } : { url, title };
}

function resultList(value: unknown): unknown[] | null {
    const unwrapped = parseJsonValue(value);
    if (Array.isArray(unwrapped)) return unwrapped;
    const record = asRecord(unwrapped);
    if (!record) return null;

    for (const key of RESULT_LIST_KEYS) {
        const field = record[key];
        if (Array.isArray(field)) return field;
    }

    return null;
}

/** Pull http(s) hits out of a `web_search` tool payload. */
export function parseSearchSources(output: unknown): SearchCitationSource[] {
    const list = resultList(output);
    if (!list) {
        const single = parseSearchSource(output);
        return single ? [single] : [];
    }
    const sources: SearchCitationSource[] = [];
    for (const item of list) {
        const source = parseSearchSource(item);
        if (source) sources.push(source);
    }

    return sources;
}

/** One results array per `web_search` call, in message order. In-flight calls are empty. */
export function citationTurnsFromParts(
    parts: readonly ChatMessagePart[],
): ReadonlyArray<readonly SearchCitationSource[]> {
    const turns: SearchCitationSource[][] = [];
    for (const part of parts) {
        if (part.type !== 'dynamic-tool' || part.toolName !== 'web_search') continue;
        turns.push(part.state === 'output-available' ? parseSearchSources(part.output) : []);
    }

    return turns;
}

function resultsForTurn(
    turns: ReadonlyArray<readonly SearchCitationSource[]>,
    turn: number,
): readonly SearchCitationSource[] | undefined {
    const exact = turns[turn];
    if (exact) return exact;
    // Models sometimes 1-index the first search as turn1 when there is only that call.
    if (turn === turns.length && turn > 0) return turns[turn - 1];
    return undefined;
}

function resolveRef(
    ref: string,
    turns: ReadonlyArray<readonly SearchCitationSource[]>,
): SearchCitationSource | undefined {
    const match = CITE_REF.exec(ref);
    if (!match) return undefined;
    const kind = match[2].toLowerCase();
    if (!SEARCH_KINDS.has(kind)) return undefined;
    return resultsForTurn(turns, Number(match[1]))?.[Number(match[3])];
}

function toCiteLink(n: number, source: SearchCitationSource): string {
    const href = /[()\s]/.test(source.url) ? `<${source.url}>` : source.url;
    const title = source.title.replace(/["\\]/g, '').trim() || hostnameOf(source.url);
    return `[${n}](${href} "${title}")`;
}

function mapProse(text: string, map: (prose: string) => string): string {
    let result = '';
    let rest = text;
    while (rest.length > 0) {
        const open = rest.indexOf('```');
        if (open === -1) {
            result += map(rest);
            break;
        }
        result += map(rest.slice(0, open));
        const afterOpen = rest.slice(open + 3);
        const close = afterOpen.indexOf('```');
        if (close === -1) {
            result += rest.slice(open);
            break;
        }
        result += rest.slice(open, open + 3 + close + 3);
        rest = afterOpen.slice(close + 3);
    }

    return result;
}

function hideTrailingIncomplete(text: string): string {
    const open = text.lastIndexOf(CITE_OPEN);
    if (open === -1) return text;
    if (!text.includes(CITE_CLOSE, open)) return text.slice(0, open);
    return text;
}

/**
 * Replace complete cite tokens with numbered markdown links (title present so
 * the renderer can show a footnote mark). Incomplete trailing tokens are
 * dropped so streaming does not flash private-use glyphs. Tokens inside
 * fenced code are left alone.
 */
export function rewriteSearchCitations(
    text: string,
    turns: ReadonlyArray<readonly SearchCitationSource[]> = [],
): SearchCitations {
    if (!text.includes(CITE_OPEN)) return { text, citations: [] };

    const seen = new Map<string, { number: number; source: SearchCitationSource }>();
    let next = 1;

    const replaced = mapProse(text, (prose) =>
        prose.replace(CITE_TOKEN, (_all, inner: string) => {
            const links: string[] = [];
            for (const ref of inner.split(CITE_SEP).filter(Boolean)) {
                const source = resolveRef(ref, turns);
                if (!source) continue;
                let entry = seen.get(source.url);
                if (!entry) {
                    entry = { number: next, source };
                    seen.set(source.url, entry);
                    next += 1;
                }
                links.push(toCiteLink(entry.number, source));
            }

            return links.join('');
        }),
    );

    return {
        text: hideTrailingIncomplete(replaced),
        citations: [...seen.values()].map((entry) => entry.source),
    };
}
