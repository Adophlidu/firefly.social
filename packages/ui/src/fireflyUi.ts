import priceChart from '@dimensiondev/client-tools/schemas/price-chart.json' with { type: 'json' };
import sandboxPreview from '@dimensiondev/client-tools/schemas/sandbox-preview.json' with { type: 'json' };

/** Agent instruction: at most four client-tool comments per turn. */
export const MAX_CLIENT_TOOLS_PER_TURN = 4;

const TOOL_NAME = /^@firefly\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const FENCE = /^```(@firefly\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*)[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*$/;
const HTML_COMMENT = /<!--([\s\S]*?)-->/g;
const FIREFLY_UI_COMMENT = /<!--\s*firefly-ui\b[\s\S]*?-->/g;

interface ClientToolSchema {
    readonly name: string;
    readonly schema: {
        readonly required?: readonly string[];
        readonly properties?: Readonly<Record<string, unknown>>;
    };
}

export interface ClientToolInvocation {
    readonly name: string;
    readonly payload: Record<string, unknown>;
}

export type MarkdownSegment =
    | { readonly type: 'markdown'; readonly text: string }
    | { readonly type: 'client-tool'; readonly name: string; readonly payload: Record<string, unknown> };

function catalogEntry(tool: ClientToolSchema): readonly [string, ClientToolSchema] {
    return [tool.name, tool];
}

const CATALOG: ReadonlyMap<string, ClientToolSchema> = new Map([
    catalogEntry(priceChart),
    catalogEntry(sandboxPreview),
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidPayload(tool: ClientToolSchema, payload: unknown): payload is Record<string, unknown> {
    if (!isPlainObject(payload)) return false;
    const properties = tool.schema.properties ?? {};
    for (const key of Object.keys(payload)) {
        if (!(key in properties)) return false;
    }

    for (const key of tool.schema.required ?? []) {
        if (!(key in payload)) return false;
    }

    return true;
}

function parseFireflyUiInner(inner: string): ClientToolInvocation | null {
    const trimmed = inner.trim();
    if (!trimmed.startsWith('firefly-ui')) return null;
    const rest = trimmed.slice('firefly-ui'.length).trim();
    const fence = FENCE.exec(rest);
    if (!fence) return null;
    const name = fence[1];
    if (!name || !TOOL_NAME.test(name)) return null;
    const tool = CATALOG.get(name);
    if (!tool) return null;

    const body = fence[2];
    if (body === undefined) return null;

    let payload: unknown;
    try {
        payload = JSON.parse(body.trim());
    } catch {
        return null;
    }

    if (!isValidPayload(tool, payload)) return null;
    return { name, payload };
}

/** Parse one HTML comment (`<!-- … -->` or the inner body). Unknown names and invalid payloads return null. */
export function parseFireflyUiComment(source: string): ClientToolInvocation | null {
    const trimmed = source.trim();
    const wrapped = /^<!--([\s\S]*)-->$/.exec(trimmed);
    return parseFireflyUiInner(wrapped ? wrapped[1] : trimmed);
}

/**
 * Split assistant markdown so each `<!-- firefly-ui -->` comment becomes a
 * client-tool segment. Invalid, extra-key, or unknown-name comments stay in
 * the markdown (react-markdown drops HTML comments). Caps at
 * {@link MAX_CLIENT_TOOLS_PER_TURN}.
 */
export function splitMarkdownWithClientTools(source: string): MarkdownSegment[] {
    const segments: MarkdownSegment[] = [];
    let lastIndex = 0;
    let accepted = 0;
    const pattern = new RegExp(HTML_COMMENT.source, 'g');

    for (const match of source.matchAll(pattern)) {
        if (accepted >= MAX_CLIENT_TOOLS_PER_TURN) break;
        const inner = match[1];
        const start = match.index;
        if (inner === undefined || start === undefined) continue;
        const invocation = parseFireflyUiInner(inner);
        if (!invocation) continue;
        if (start > lastIndex) {
            segments.push({ type: 'markdown', text: source.slice(lastIndex, start) });
        }
        segments.push({ type: 'client-tool', name: invocation.name, payload: invocation.payload });
        lastIndex = start + match[0].length;
        accepted += 1;
    }

    if (lastIndex < source.length) {
        segments.push({ type: 'markdown', text: source.slice(lastIndex) });
    }
    if (segments.length === 0) {
        return [{ type: 'markdown', text: source }];
    }
    return segments;
}

/** Drop firefly-ui HTML comments from copy text so the clipboard stays prose. */
export function stripFireflyUiComments(source: string): string {
    return source.replace(FIREFLY_UI_COMMENT, '\n').replace(/\n{3,}/g, '\n\n');
}

export function markdownHasClientTool(source: string, name: string): boolean {
    return splitMarkdownWithClientTools(source).some(
        (segment) => segment.type === 'client-tool' && segment.name === name,
    );
}

export function partsHaveClientTool(
    parts: Iterable<{ readonly type: string; readonly text?: string }>,
    name: string,
): boolean {
    for (const part of parts) {
        if (part.type === 'text' && part.text && markdownHasClientTool(part.text, name)) return true;
    }

    return false;
}
