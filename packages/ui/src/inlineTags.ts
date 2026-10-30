/**
 * Folds an exact `<tag attr="…">text</tag>` pair in markdown back into one node.
 *
 * react-markdown renders no raw HTML, so such a tag arrives as two html nodes
 * around the inner text: the tags are dropped and the text survives as the
 * fallback. A plugin built here folds that shape (and only that shape) into a
 * node remark-rehype turns into the element, for the renderer to map to a
 * component. Anything else stays as it was.
 */

import type { Plugin } from 'unified';

/** The slice of mdast this module touches; `@types/mdast` is not a dependency of this package. */
interface MdNode {
    type: string;
    value?: string;
    children?: MdNode[];
}

export interface MdParent extends MdNode {
    children: MdNode[];
}

interface MdHtml extends MdNode {
    type: 'html';
    value: string;
}

interface InlineTagOptions<Node extends MdParent> {
    tag: string;
    attribute: string;
    /** The attribute value checked and normalized, or null to leave the tags alone. */
    parse: (value: string) => string | null;
    build: (value: string, children: MdNode[]) => Node;
}

function isHtml(node: unknown): node is MdHtml {
    return (
        typeof node === 'object' &&
        node !== null &&
        (node as { type?: unknown }).type === 'html' &&
        typeof (node as { value?: unknown }).value === 'string'
    );
}

function isParent(node: unknown): node is MdParent {
    return typeof node === 'object' && node !== null && Array.isArray((node as { children?: unknown }).children);
}

export function createInlineTagPlugin<Node extends MdParent>({
    tag,
    attribute,
    parse,
    build,
}: InlineTagOptions<Node>): Plugin {
    const openTag = new RegExp(`^<${tag}\\s+${attribute}="([^"]+)"\\s*>$`, 'i');
    const closeTag = new RegExp(`^</${tag}\\s*>$`, 'i');

    function fold(parent: MdParent): void {
        const children: unknown[] = parent.children;
        for (let index = 0; index < children.length; index += 1) {
            const node = children[index];
            if (isParent(node)) fold(node);
            if (!isHtml(node)) continue;
            const open = openTag.exec(node.value.trim());
            if (!open) continue;
            const value = parse(open[1]!);
            if (value === null) continue;

            const closeIndex = children.findIndex(
                (candidate, position) => position > index && isHtml(candidate) && closeTag.test(candidate.value.trim()),
            );
            if (closeIndex === -1) continue;

            const inner = children.slice(index + 1, closeIndex) as MdNode[];
            children.splice(index, closeIndex - index + 1, build(value, inner));
        }
    }

    return function () {
        return (tree) => {
            if (isParent(tree)) fold(tree);
        };
    };
}
