import type { ChatMessagePart } from '#/chatToolTypes.js';
import { CITE_TITLE_PREFIX } from '#/markdownLinkView.js';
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
const RESULT_LIST_KEYS = ['results', 'sources', 'citations', 'organic', 'items', 'list', 'data', 'matches'] as const;
const ENVELOPE_KEYS = ['result', 'output', 'payload', 'web', 'search', 'response', 'body'] as const;
const URL_KEYS = ['url', 'link', 'href', 'uri', 'formattedUrl', 'displayUrl', 'source_url', 'sourceUrl'] as const;
const HTTP_URL = /https?:\/\/[^\s<>"'`)\]}]+/g;

function toolKey(name: string): string {
    return name.toLowerCase().replaceAll('_', '-');
}

function isWebSearchTool(name: string): boolean {
    const key = toolKey(name);
    return key === 'websearch' || /(?:^|[/:-])web-?search$/.test(key);
}

function isWebFetchTool(name: string): boolean {
    const key = toolKey(name);
    return key === 'webfetch' || /(?:^|[/:-])web-?fetch$/.test(key);
}

function toolNames(part: ChatMessagePart & { type: 'dynamic-tool' }): readonly string[] {
    const eveName = part.toolMetadata?.eve?.name;
    return eveName && eveName !== part.toolName ? [part.toolName, eveName] : [part.toolName];
}

function partIsWebSearch(part: ChatMessagePart & { type: 'dynamic-tool' }): boolean {
    return toolNames(part).some(isWebSearchTool);
}

function partIsWebFetch(part: ChatMessagePart & { type: 'dynamic-tool' }): boolean {
    return toolNames(part).some(isWebFetchTool);
}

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
    const trimmed = value.trim().replace(/[.,;:]+$/, '');
    return remoteImageUrl(trimmed) ?? null;
}

function sourcesFromText(text: string): SearchCitationSource[] {
    const found = text.match(HTTP_URL) ?? [];
    const sources: SearchCitationSource[] = [];
    const seen = new Set<string>();
    for (const raw of found) {
        const url = httpUrl(raw);
        if (!url || seen.has(url)) continue;
        seen.add(url);
        sources.push({ url, title: hostnameOf(url) });
    }

    return sources;
}

function unwrapEnvelope(value: unknown): unknown {
    let current = parseJsonValue(value);
    for (let depth = 0; depth < 4; depth += 1) {
        const record = asRecord(current);
        if (!record) return current;

        if (Array.isArray(record.content)) {
            const texts: string[] = [];
            for (const entry of record.content) {
                const item = asRecord(entry);
                const text = asString(item?.text) ?? asString(item?.content);
                if (text) texts.push(text);
            }

            if (texts.length === 1) {
                current = parseJsonValue(texts[0]);
                continue;
            }
            if (texts.length > 1) return texts.join('\n');
        }

        const kind = asString(record.type);
        if (kind === 'text' || kind === 'json') {
            const inner = record.value ?? record.text;
            if (inner !== undefined && inner !== current) {
                current = parseJsonValue(inner);
                continue;
            }
        }

        let next: unknown;
        for (const key of ENVELOPE_KEYS) {
            const inner: unknown = record[key];
            if (inner !== undefined && inner !== null && inner !== record) {
                next = inner;
                break;
            }
        }

        if (next === undefined) return current;
        current = parseJsonValue(next);
    }

    return current;
}

function parseSearchSource(item: unknown): SearchCitationSource | null {
    if (typeof item === 'string') {
        const url = httpUrl(item);
        if (url) return { url, title: hostnameOf(url) };
        return sourcesFromText(item)[0] ?? null;
    }
    const record = asRecord(parseJsonValue(item));
    const url = httpUrl(pickString(record, URL_KEYS) ?? pickString(asRecord(record?.source), URL_KEYS));
    if (!url) {
        const scraped = sourcesFromText(JSON.stringify(item ?? ''));
        return scraped[0] ?? null;
    }
    const title = pickString(record, ['title', 'name', 'headline']) ?? hostnameOf(url);
    const description = pickString(record, ['snippet', 'description', 'summary', 'content']) ?? undefined;
    return description ? { url, title, description } : { url, title };
}

function resultList(value: unknown): unknown[] | null {
    const unwrapped = unwrapEnvelope(value);
    if (Array.isArray(unwrapped)) return unwrapped;
    const record = asRecord(unwrapped);
    if (!record) return null;

    for (const key of RESULT_LIST_KEYS) {
        const field = record[key];
        if (Array.isArray(field)) return field;
    }

    return null;
}

function pushUnique(into: SearchCitationSource[], source: SearchCitationSource): void {
    if (into.some((item) => item.url === source.url)) return;
    into.push(source);
}

/** Pull http(s) hits out of a search/fetch tool payload. */
export function parseSearchSources(output: unknown): SearchCitationSource[] {
    const sources: SearchCitationSource[] = [];
    const unwrapped = unwrapEnvelope(output);
    const list = resultList(output);
    if (list) {
        for (const item of list) {
            const source = parseSearchSource(item);
            if (source) pushUnique(sources, source);
        }
    } else if (typeof unwrapped === 'string') {
        for (const source of sourcesFromText(unwrapped)) pushUnique(sources, source);
    } else {
        const single = parseSearchSource(unwrapped);
        if (single) pushUnique(sources, single);
    }

    if (sources.length === 0) {
        if (typeof output === 'string') {
            for (const source of sourcesFromText(output)) pushUnique(sources, source);
        } else if (output !== undefined) {
            for (const source of sourcesFromText(JSON.stringify(output))) pushUnique(sources, source);
        }
    }

    const actionUrl = httpUrl(pickString(asRecord(asRecord(unwrapped)?.action), ['url']));
    if (actionUrl) pushUnique(sources, { url: actionUrl, title: hostnameOf(actionUrl) });

    return sources;
}

function sourcesFromToolPart(part: ChatMessagePart & { type: 'dynamic-tool' }): SearchCitationSource[] {
    const sources = parseSearchSources(part.output);
    for (const source of parseSearchSources(part.input)) pushUnique(sources, source);

    return sources;
}

function looksLikeSearchOutput(output: unknown): boolean {
    const unwrapped = unwrapEnvelope(output);
    if (Array.isArray(unwrapped)) {
        return unwrapped.some((item) => asRecord(item)?.type === 'web_search_result');
    }
    const record = asRecord(unwrapped);
    if (!record) return false;
    return ['sources', 'citations'].some((key) => {
        const field = record[key];
        return Array.isArray(field) && field.length > 0;
    });
}

function mergeUnique(
    into: readonly SearchCitationSource[],
    extra: readonly SearchCitationSource[],
): SearchCitationSource[] {
    const next = [...into];
    for (const source of extra) pushUnique(next, source);

    return next;
}

/** One results array per `web_search` call, in message order. In-flight calls are empty. */
export function citationTurnsFromParts(
    parts: readonly ChatMessagePart[],
): ReadonlyArray<readonly SearchCitationSource[]> {
    const turns: SearchCitationSource[][] = [];
    const extra: SearchCitationSource[] = [];
    for (const part of parts) {
        if (part.type !== 'dynamic-tool') continue;
        if (partIsWebSearch(part) || (part.state === 'output-available' && looksLikeSearchOutput(part.output))) {
            turns.push(part.state === 'output-available' ? sourcesFromToolPart(part) : []);
            continue;
        }
        if (part.state === 'output-available' && partIsWebFetch(part)) {
            for (const source of sourcesFromToolPart(part)) pushUnique(extra, source);
        }
    }

    if (extra.length === 0) return turns;
    if (turns.length === 0) return [extra];
    turns[turns.length - 1] = mergeUnique(turns[turns.length - 1], extra);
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

function flattenSources(turns: ReadonlyArray<readonly SearchCitationSource[]>): readonly SearchCitationSource[] {
    const flat: SearchCitationSource[] = [];
    for (const turn of turns) {
        for (const source of turn) pushUnique(flat, source);
    }

    return flat;
}

function resolveRef(
    ref: string,
    turns: ReadonlyArray<readonly SearchCitationSource[]>,
    flat: readonly SearchCitationSource[],
): SearchCitationSource | undefined {
    const match = CITE_REF.exec(ref);
    if (!match) return undefined;
    const kind = match[2].toLowerCase();
    if (!SEARCH_KINDS.has(kind)) return undefined;
    const index = Number(match[3]);
    return resultsForTurn(turns, Number(match[1]))?.[index] ?? flat[index];
}

/** One ChatGPT-style capsule per cite token: hostname, optional `|+N`, `cite:` title. */
function toCiteCapsule(primary: SearchCitationSource, extraCount: number): string {
    const href = /[()\s]/.test(primary.url) ? `<${primary.url}>` : primary.url;
    const host = hostnameOf(primary.url).replace(/^www\./i, '');
    const label = extraCount > 0 ? `${host}|+${extraCount}` : host;
    const titleText = primary.title.replace(/["\\]/g, '').trim() || host;
    return `[${label}](${href} "${CITE_TITLE_PREFIX}${titleText}")`;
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
 * Replace complete cite tokens with one hostname capsule each (favicon + host,
 * optional `|+N` when the token cites several sources). Incomplete trailing
 * tokens are dropped so streaming does not flash private-use glyphs. Tokens
 * inside fenced code are left alone. Refs that cannot be resolved to a URL are
 * stripped — capsules only render when there is a source to open.
 */
export function rewriteSearchCitations(
    text: string,
    turns: ReadonlyArray<readonly SearchCitationSource[]> = [],
): SearchCitations {
    if (!text.includes(CITE_OPEN)) return { text, citations: [] };

    const flat = flattenSources(turns);
    const citations: SearchCitationSource[] = [];
    const seenUrls = new Set<string>();

    const replaced = mapProse(text, (prose) =>
        prose.replace(CITE_TOKEN, (_all, inner: string) => {
            const group: SearchCitationSource[] = [];
            const groupSeen = new Set<string>();
            for (const ref of inner.split(CITE_SEP).filter(Boolean)) {
                const source = resolveRef(ref, turns, flat);
                if (!source || groupSeen.has(source.url)) continue;
                groupSeen.add(source.url);
                group.push(source);
                if (!seenUrls.has(source.url)) {
                    seenUrls.add(source.url);
                    citations.push(source);
                }
            }
            if (group.length === 0) return '';
            return toCiteCapsule(group[0], group.length - 1);
        }),
    );

    return {
        text: hideTrailingIncomplete(replaced),
        citations,
    };
}
