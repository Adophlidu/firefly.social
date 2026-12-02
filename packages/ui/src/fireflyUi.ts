import articleCard from '@dimensiondev/ai-client-tools/schemas/article-card.json' with { type: 'json' };
import perpsCard from '@dimensiondev/ai-client-tools/schemas/perps-card.json' with { type: 'json' };
import postDraft from '@dimensiondev/ai-client-tools/schemas/post-draft.json' with { type: 'json' };
import predictionEvent from '@dimensiondev/ai-client-tools/schemas/prediction-event.json' with { type: 'json' };
import predictionTrader from '@dimensiondev/ai-client-tools/schemas/prediction-trader.json' with { type: 'json' };
import priceChart from '@dimensiondev/ai-client-tools/schemas/price-chart.json' with { type: 'json' };
import sandboxPreview from '@dimensiondev/ai-client-tools/schemas/sandbox-preview.json' with { type: 'json' };
import socialChannel from '@dimensiondev/ai-client-tools/schemas/social-channel.json' with { type: 'json' };
import socialPost from '@dimensiondev/ai-client-tools/schemas/social-post.json' with { type: 'json' };
import socialProfile from '@dimensiondev/ai-client-tools/schemas/social-profile.json' with { type: 'json' };
import tokenCard from '@dimensiondev/ai-client-tools/schemas/token-card.json' with { type: 'json' };
import transactionCard from '@dimensiondev/ai-client-tools/schemas/transaction-card.json' with { type: 'json' };
import walletCard from '@dimensiondev/ai-client-tools/schemas/wallet-card.json' with { type: 'json' };

/** Agent instruction: at most four client-tool comments per turn. */
export const MAX_CLIENT_TOOLS_PER_TURN = 4;

const TOOL_NAME = /^@firefly\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const FENCE = /^```(@firefly\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*)[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*$/;
const HTML_COMMENT = /<!--([\s\S]*?)-->/g;
const FIREFLY_UI_COMMENT = /<!--\s*firefly-ui\b[\s\S]*?-->/g;
const FIREFLY_UI_PREFIX = 'firefly-ui';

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
    catalogEntry(tokenCard),
    catalogEntry(predictionEvent),
    catalogEntry(predictionTrader),
    catalogEntry(articleCard),
    catalogEntry(walletCard),
    catalogEntry(transactionCard),
    catalogEntry(socialPost),
    catalogEntry(socialProfile),
    catalogEntry(socialChannel),
    catalogEntry(perpsCard),
    catalogEntry(postDraft),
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

function isFireflyUiInner(inner: string): boolean {
    return inner.trimStart().startsWith(FIREFLY_UI_PREFIX);
}

/**
 * Index of a trailing unclosed `<!--` that is already a firefly-ui comment, or
 * is still a prefix of one (`<!--`, `<!-- f`, …). react-markdown escapes HTML
 * comments as visible text, so streaming must hide these until `-->` arrives.
 */
function unclosedFireflyUiIndex(source: string): number {
    const start = source.lastIndexOf('<!--');
    if (start === -1) return -1;
    if (source.includes('-->', start + 4)) return -1;
    const trimmed = source.slice(start + 4).trimStart();
    if (trimmed === '' || trimmed.startsWith(FIREFLY_UI_PREFIX) || FIREFLY_UI_PREFIX.startsWith(trimmed)) {
        return start;
    }
    return -1;
}

function pushMarkdown(segments: MarkdownSegment[], text: string): void {
    if (text.length === 0) return;
    segments.push({ type: 'markdown', text });
}

function opensFireflyUi(afterOpener: string): boolean {
    const closeAt = afterOpener.indexOf('-->');
    const inner = (closeAt === -1 ? afterOpener : afterOpener.slice(0, closeAt)).trimStart();
    if (inner.startsWith(FIREFLY_UI_PREFIX)) return true;
    if (closeAt !== -1) return false;
    const firstToken = inner.split(/\s/, 1)[0] ?? '';
    return firstToken !== '' && FIREFLY_UI_PREFIX.startsWith(firstToken);
}

/**
 * Force every firefly-ui HTML comment onto its own line. Models sometimes drop
 * the blank line before `<!-- firefly-ui`, leaving the opener inline in the
 * previous paragraph; markdown then renders the inner ```@firefly/… ``` fence
 * as a visible JSON block until `-->` streams in. A single leading newline is
 * enough for markdown to treat the comment as one HTML block, so the streaming
 * split can hide it until the card mounts.
 */
export function isolateFireflyUiComments(source: string): string {
    if (!source.includes('<!--')) return source;
    let result = '';
    let index = 0;
    for (;;) {
        const open = source.indexOf('<!--', index);
        if (open === -1) return result + source.slice(index);
        result += source.slice(index, open);
        if (open > 0 && source[open - 1] !== '\n' && opensFireflyUi(source.slice(open + 4))) {
            result += '\n';
        }
        result += '<!--';
        index = open + 4;
    }
}

function parseFireflyUiInner(inner: string): ClientToolInvocation | null {
    const trimmed = inner.trim();
    if (!trimmed.startsWith(FIREFLY_UI_PREFIX)) return null;
    const rest = trimmed.slice(FIREFLY_UI_PREFIX.length).trim();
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
 * client-tool segment. Invalid, extra-key, unknown-name, over-cap, and
 * still-unclosed firefly-ui comments are omitted — react-markdown escapes HTML
 * comments as visible text, which would flash the markup before the card
 * mounts. Caps at {@link MAX_CLIENT_TOOLS_PER_TURN}.
 */
export function splitMarkdownWithClientTools(source: string): MarkdownSegment[] {
    const segments: MarkdownSegment[] = [];
    let lastIndex = 0;
    let accepted = 0;
    const pattern = new RegExp(HTML_COMMENT.source, 'g');

    for (const match of source.matchAll(pattern)) {
        const inner = match[1];
        const start = match.index;
        if (inner === undefined || start === undefined) continue;
        const invocation = parseFireflyUiInner(inner);
        if (invocation && accepted < MAX_CLIENT_TOOLS_PER_TURN) {
            pushMarkdown(segments, source.slice(lastIndex, start));
            segments.push({ type: 'client-tool', name: invocation.name, payload: invocation.payload });
            lastIndex = start + match[0].length;
            accepted += 1;
            continue;
        }
        if (isFireflyUiInner(inner)) {
            pushMarkdown(segments, source.slice(lastIndex, start));
            lastIndex = start + match[0].length;
        }
    }

    let rest = source.slice(lastIndex);
    const pending = unclosedFireflyUiIndex(rest);
    if (pending !== -1) rest = rest.slice(0, pending);
    pushMarkdown(segments, rest);
    return segments.length === 0 ? [{ type: 'markdown', text: '' }] : segments;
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
