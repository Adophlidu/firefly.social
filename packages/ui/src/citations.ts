/**
 * Paragraph-end citations in assistant markdown.
 *
 * The agent marks a citation explicitly: a markdown link whose title starts
 * with `cite` (`[Reuters](https://… "cite: Fed holds rates")`). A link without
 * that title is a body link and stays one, even when it points at the same
 * page — citations are never inferred from body links.
 *
 * `remarkCitations` takes every cite out of its block (paragraph, heading,
 * table cell) and appends them, grouped, as one `<cite>` element at the end
 * of that block, so a cite the model put mid-sentence still lands at the end.
 * A cite whose URL is not http(s) is dropped.
 */

import type { Plugin } from 'unified';

/** The slice of mdast this module touches; `@types/mdast` is not a dependency of this package. */
interface MdNode {
    type: string;
    value?: string;
    url?: string;
    title?: string | null;
    children?: MdNode[];
    data?: Record<string, unknown>;
}

const CITE_TITLE = /^cite\b\s*:?\s*/i;
const BLOCKS = new Set(['paragraph', 'heading', 'tableCell']);
const PRIVATE_USE_CITE = /\uE200[^\uE200\uE201]*\uE201|[\uE200-\uE202]/g;

export interface CiteSource {
    readonly url: string;
    /** Hostname without `www.`. */
    readonly hostname: string;
    /** Page title from `cite: …`, else the link text, else the hostname. */
    readonly title: string;
}

export function isCiteTitle(title: string | null | undefined): boolean {
    return typeof title === 'string' && CITE_TITLE.test(title.trim());
}

function hostnameOf(url: string): string {
    try {
        return new URL(url).hostname.replace(/^www\./i, '');
    } catch {
        return '';
    }
}

/** A cite link's source, or null when its URL is not a usable http(s) link. */
export function citeSource(href: string, title: string, label: string): CiteSource | null {
    let url: URL;
    try {
        url = new URL(href);
    } catch {
        return null;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const hostname = hostnameOf(url.href);
    if (!hostname) return null;
    const pageTitle = title.trim().replace(CITE_TITLE, '').trim();
    return { url: url.href, hostname, title: pageTitle || label.trim() || hostname };
}

function isCiteLink(node: MdNode): boolean {
    return node.type === 'link' && isCiteTitle(node.title);
}

/** Remove cite links under `node` (any depth); valid ones are pushed to `into`. True when any was removed. */
function takeCites(node: MdNode, into: MdNode[]): boolean {
    const children = node.children;
    if (!children) return false;
    let removed = false;
    for (let index = 0; index < children.length; index += 1) {
        const child = children[index]!;
        if (isCiteLink(child)) {
            if (child.url && citeSource(child.url, child.title ?? '', '')) into.push(child);
            children.splice(index, 1);
            index -= 1;
            removed = true;
            continue;
        }
        if (takeCites(child, into)) removed = true;
    }
    return removed;
}

function trimTrailingSpace(node: MdNode): void {
    const last = node.children?.at(-1);
    if (!last) return;
    if (last.type === 'text' && typeof last.value === 'string') {
        last.value = last.value.replace(/\s+$/, '');
        if (last.value === '') {
            node.children!.pop();
            trimTrailingSpace(node);
        }
        return;
    }
    if (last.type !== 'inlineCode') trimTrailingSpace(last);
}

function dedupe(links: MdNode[]): MdNode[] {
    const seen = new Set<string>();
    return links.filter((link) => {
        const key = link.url ?? '';
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function visit(node: MdNode): void {
    if (BLOCKS.has(node.type)) {
        const cites: MdNode[] = [];
        if (!takeCites(node, cites)) return;
        trimTrailingSpace(node);
        if (cites.length > 0)
            node.children!.push({ type: 'citeGroup', children: dedupe(cites), data: { hName: 'cite' } });
        return;
    }
    for (const child of node.children ?? []) visit(child);
}

export const remarkCitations: Plugin = function () {
    return (tree) => visit(tree as MdNode);
};

/**
 * While a reply streams, a cite whose closing `)` has not arrived yet would
 * flash as raw `[Reuters](https://… "cite` text. Hide that trailing fragment
 * once its title shows it is a cite; it renders when the link completes.
 */
export function hidePendingCite(text: string): string {
    const open = text.lastIndexOf('[');
    if (open === -1) return text;
    const tail = text.slice(open);
    if (tail.includes('\n')) return text;
    if (!/^\[[^\]]*\]\(\s*\S+\s+["']cite/i.test(tail)) return text;
    if (/["']\s*\)/.test(tail)) return text;
    return text.slice(0, open).replace(/[ \t]+$/, '');
}

/** Drop private-use cite tokens (`U+E200 cite U+E202 ref U+E201`); they carry no URL to show. */
export function stripPrivateUseCites(text: string): string {
    return text.includes('\uE200') || text.includes('\uE201') || text.includes('\uE202')
        ? text.replace(PRIVATE_USE_CITE, '')
        : text;
}
