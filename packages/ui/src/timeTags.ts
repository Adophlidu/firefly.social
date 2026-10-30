/**
 * `<time datetime="…">UTC text</time>` in assistant markdown, as a node.
 *
 * The agent stamps clock times this way so the client can show them in the
 * reader's own timezone. The UTC text inside is the fallback wherever the
 * tag is not handled; see `inlineTags.ts` for how the pair is folded.
 */

import { createInlineTagPlugin, type MdParent } from '#/inlineTags.js';

export interface TimeNode extends MdParent {
    type: 'time';
    dateTime: string;
    data: { hName: 'time'; hProperties: { dateTime: string } };
}

/** A parsable ISO 8601 instant, or null. The value is user-visible later, so it is checked here. */
function parseInstant(value: string): string | null {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : value;
}

export const remarkTimeTags = createInlineTagPlugin<TimeNode>({
    tag: 'time',
    attribute: 'datetime',
    parse: parseInstant,
    build: (dateTime, children) => ({
        type: 'time',
        dateTime,
        children,
        data: { hName: 'time', hProperties: { dateTime } },
    }),
});
