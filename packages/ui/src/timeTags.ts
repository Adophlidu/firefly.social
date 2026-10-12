/**
 * `<time datetime="…">UTC text</time>` in assistant markdown, as a node.
 *
 * The agent stamps clock times this way so the client can show them in the
 * reader's own timezone. react-markdown renders no raw HTML, which is right
 * for everything else the model might emit: the open and close tags are
 * dropped and the UTC text inside survives as the fallback. This plugin
 * folds that tag pair back into one `time` node carrying the instant, which
 * remark-rehype turns into a `<time>` element the renderer maps to a
 * component. Anything that is not exactly this shape stays as it was.
 */

import type { Plugin } from 'unified';

const OPEN_TAG = /^<time\s+datetime="([^"]+)"\s*>$/i;
const CLOSE_TAG = /^<\/time\s*>$/i;

/** The slice of mdast this plugin touches; `@types/mdast` is not a dependency of this package. */
interface MdNode {
    type: string;
    value?: string;
    children?: MdNode[];
}

interface MdParent extends MdNode {
    children: MdNode[];
}

interface MdHtml extends MdNode {
    type: 'html';
    value: string;
}

export interface TimeNode extends MdParent {
    type: 'time';
    dateTime: string;
    data: { hName: 'time'; hProperties: { dateTime: string } };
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

/** A parsable ISO 8601 instant, or null. The value is user-visible later, so it is checked here. */
function parseInstant(value: string): string | null {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : value;
}

function foldTimeTags(parent: MdParent): void {
    const children: unknown[] = parent.children;
    for (let index = 0; index < children.length; index += 1) {
        const node = children[index];
        if (isParent(node)) foldTimeTags(node);
        if (!isHtml(node)) continue;
        const open = OPEN_TAG.exec(node.value.trim());
        if (!open) continue;
        const dateTime = parseInstant(open[1]!);
        if (dateTime === null) continue;

        const closeIndex = children.findIndex(
            (candidate, position) => position > index && isHtml(candidate) && CLOSE_TAG.test(candidate.value.trim()),
        );
        if (closeIndex === -1) continue;

        const inner = children.slice(index + 1, closeIndex) as MdNode[];
        const time: TimeNode = {
            type: 'time',
            dateTime,
            children: inner,
            data: { hName: 'time', hProperties: { dateTime } },
        };
        children.splice(index, closeIndex - index + 1, time);
    }
}

export const remarkTimeTags: Plugin = function () {
    return (tree) => {
        if (isParent(tree)) foldTimeTags(tree);
    };
};
