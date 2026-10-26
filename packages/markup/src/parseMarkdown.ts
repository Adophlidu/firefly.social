import type {
    BlockContent,
    Definition,
    ListItem as MdastListItem,
    PhrasingContent,
    Root,
    RootContent,
    TableCell as MdastTableCell,
} from 'mdast';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { type PluggableList, unified } from 'unified';

import type { Block, Document, Inline, ListItemBlock, TableCell } from '#/schema.js';

export interface ParseMarkdownOptions {
    /** GFM tables / strikethrough / task lists / autolinks. Default `true`. */
    gfm?: boolean;
    /** `remark-breaks` — a single newline becomes a hard break. Default `false`. */
    hardBreaks?: boolean;
    /** Extra remark plugins, e.g. `remarkCjkFriendlyStrong` for article bodies. */
    plugins?: PluggableList;
    /** Run on the raw string before parsing (e.g. unescape Mirror `\*\*`). */
    preprocess?: (source: string) => string;
}

function processor(options: ParseMarkdownOptions) {
    return unified()
        .use(remarkParse)
        .use((options.gfm ?? true) ? [remarkGfm] : [])
        .use(options.hardBreaks ? [remarkBreaks] : [])
        .use(options.plugins ?? []);
}

function collectDefinitions(root: Root): Map<string, Definition> {
    const defs = new Map<string, Definition>();
    const visit = (nodes: RootContent[]) => {
        for (const node of nodes) {
            if (node.type === 'definition') defs.set(node.identifier.toLowerCase(), node);
            if ('children' in node && Array.isArray(node.children)) visit(node.children as RootContent[]);
        }
    };
    visit(root.children);
    return defs;
}

/**
 * GFM autolink literals run until whitespace, so spam that glues `https://` onto CJK text
 * (`https://dexs：ston.fi`) becomes a link whose href `new URL()` rejects; next/link then
 * reports `Cannot prefetch` on every render. Relative hrefs resolve against a dummy base.
 */
function isParseableHref(href: string) {
    return URL.canParse(href, 'https://base.invalid');
}

function mapInlines(nodes: PhrasingContent[], defs: Map<string, Definition>): Inline[] {
    const out: Inline[] = [];
    for (const node of nodes) {
        switch (node.type) {
            case 'text':
                out.push({ type: 'text', value: node.value });
                break;
            case 'emphasis':
                out.push({ type: 'emphasis', children: mapInlines(node.children, defs) });
                break;
            case 'strong':
                out.push({ type: 'strong', children: mapInlines(node.children, defs) });
                break;
            case 'delete':
                out.push({ type: 'strikethrough', children: mapInlines(node.children, defs) });
                break;
            case 'inlineCode':
                out.push({ type: 'inlineCode', value: node.value });
                break;
            case 'break':
                out.push({ type: 'break' });
                break;
            case 'link':
                if (!isParseableHref(node.url)) {
                    out.push(...mapInlines(node.children, defs));
                    break;
                }
                out.push({
                    type: 'link',
                    href: node.url,
                    title: node.title ?? null,
                    children: mapInlines(node.children, defs),
                });
                break;
            case 'image':
                out.push({ type: 'image', src: node.url, alt: node.alt ?? null, title: node.title ?? null });
                break;
            case 'linkReference': {
                const def = defs.get(node.identifier.toLowerCase());
                if (def && isParseableHref(def.url)) {
                    out.push({
                        type: 'link',
                        href: def.url,
                        title: def.title ?? null,
                        children: mapInlines(node.children, defs),
                    });
                } else {
                    out.push(...mapInlines(node.children, defs));
                }
                break;
            }
            case 'imageReference': {
                const def = defs.get(node.identifier.toLowerCase());
                if (def) out.push({ type: 'image', src: def.url, alt: node.alt ?? null, title: def.title ?? null });
                break;
            }
            case 'html':
                // Raw inline HTML — kept verbatim as text for now (spike).
                out.push({ type: 'text', value: node.value });
                break;
            default:
                break;
        }
    }

    return out;
}

function mapCell(cell: MdastTableCell, defs: Map<string, Definition>): TableCell {
    return { children: mapInlines(cell.children, defs) };
}

function mapListItem(item: MdastListItem, defs: Map<string, Definition>): ListItemBlock {
    return { type: 'listItem', children: mapBlocks(item.children, defs) };
}

function mapBlocks(nodes: BlockContent[] | RootContent[], defs: Map<string, Definition>): Block[] {
    const out: Block[] = [];
    for (const node of nodes) {
        switch (node.type) {
            case 'paragraph': {
                // A paragraph that is only an image → a block-level image.
                if (node.children.length === 1 && node.children[0]!.type === 'image') {
                    const img = node.children[0]!;
                    out.push({ type: 'image', src: img.url, alt: img.alt ?? null, title: img.title ?? null });
                    break;
                }
                out.push({ type: 'paragraph', children: mapInlines(node.children, defs) });
                break;
            }
            case 'heading':
                out.push({
                    type: 'heading',
                    level: Math.min(Math.max(node.depth, 1), 6) as 1 | 2 | 3 | 4 | 5 | 6,
                    children: mapInlines(node.children, defs),
                });
                break;
            case 'list':
                out.push({
                    type: 'list',
                    ordered: Boolean(node.ordered),
                    start: node.ordered ? (node.start ?? 1) : null,
                    items: node.children.map((item) => mapListItem(item, defs)),
                });
                break;
            case 'blockquote':
                out.push({ type: 'blockquote', children: mapBlocks(node.children, defs) });
                break;
            case 'table': {
                const [headerRow, ...bodyRows] = node.children;
                out.push({
                    type: 'table',
                    align: (node.align ?? []).map((a) => a ?? null),
                    header: headerRow ? headerRow.children.map((cell) => mapCell(cell, defs)) : [],
                    rows: bodyRows.map((row) => row.children.map((cell) => mapCell(cell, defs))),
                });
                break;
            }
            case 'code':
                out.push({ type: 'code', lang: node.lang ?? null, value: node.value });
                break;
            case 'thematicBreak':
                out.push({ type: 'thematicBreak' });
                break;
            case 'html':
                out.push({ type: 'code', lang: 'html', value: node.value });
                break;
            case 'definition':
                break; // resolved into links already
            default:
                break;
        }
    }

    return out;
}

/**
 * Parse a GFM markdown body (Snapshot proposal, article) into a {@link Document}.
 * Entities are added afterwards by {@link detectEntities}. The renderer decides
 * which block types to keep (the article "keep-list" becomes a renderer `allow`
 * filter, not a parse step).
 */
export function parseMarkdown(source: string, options: ParseMarkdownOptions = {}): Document {
    const input = options.preprocess ? options.preprocess(source) : source;
    const proc = processor(options);
    // `.parse()` runs syntax extensions (GFM tables, cjk-friendly strong); `.runSync()`
    // applies mdast transformers — `remark-breaks` is one, so `hardBreaks` and any
    // extra `plugins` go through it.
    const parsed = proc.parse(input);
    const tree = (options.hardBreaks || options.plugins?.length ? proc.runSync(parsed) : parsed) as Root;
    const defs = collectDefinitions(tree);
    return { blocks: mapBlocks(tree.children, defs) };
}
