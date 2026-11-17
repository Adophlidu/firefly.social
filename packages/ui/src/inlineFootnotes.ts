/**
 * Pandoc / PHP Markdown Extra inline footnotes (`^[source text]`). remark-gfm
 * only understands `[^id]` with a definition list, so models that mix the two
 * leak the caret form as prose. Rewrite complete inline notes into GFM.
 *
 * Models also write `^[title](url)` or `^ [title](url)` (a markdown link with a
 * stray caret, often plus a wrapping `]`). That is not a footnote — strip the
 * caret / extra bracket so the link stays a link.
 *
 * Models also wrap a source in brackets: `[来源：… — [title](url)]`, often
 * without the outer closer or with a leftover `^`. Rewrite that before
 * stripping a trailing `]`, or the inner link renders and `[来源：…` leaks.
 *
 * Models also copy a tool's URL with a raw space into a link
 * (`[Deca Labs](https://…/detail/Deca Labs?k=…)`). A space ends a CommonMark
 * link destination, so the link falls back to text and GFM autolinks only the
 * part before the space. Percent-encode those spaces; a space followed by a
 * quote still starts a link title and is left alone.
 */

const LINK_DESTINATION_WITH_SPACES = /\]\((https?:\/\/[^\s()<>]+(?: [^\s()<>"']+)+)\)/g;
const CARET_MARKDOWN_LINK = /(?<!\\)\^\s*(\[[^\]]+\]\([^)]+\))/g;
const CARET_BARE_URL = /(?<!\\)\^\s*(<?https?:\/\/[^\s<>)]+>?)/g;
const SOURCE_BRACKET_LINK = /\^?\[来源([:：])([^\]]*)\[([^\]]+)\]\(([^)]+)\)\]?/g;
const SOURCE_BRACKET = /\^?\[来源([:：])([^\]\n]+)\](?!\()/g;
const WRAPPED_MARKDOWN_LINK = /(\[[^\]]+\]\([^)]+\))\]/g;
const INLINE_FOOTNOTE = /(?<!\\)\^\[([^\]\n]+)\](?!\()/g;

function mapOutsideFences(text: string, map: (prose: string) => string): string {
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

function unusedInlineId(text: string, used: Set<string>): string {
    let n = 1;
    let id = `inline-${n}`;
    while (used.has(id) || text.includes(`[^${id}]`)) {
        n += 1;
        id = `inline-${n}`;
    }

    used.add(id);

    return id;
}

function addFootnote(body: string, original: string, used: Set<string>, defs: string[]): string {
    const id = unusedInlineId(original, used);
    defs.push(`[^${id}]: ${body.trim()}`);

    return `[^${id}]`;
}

function rewriteProse(prose: string, original: string, used: Set<string>, defs: string[]): string {
    return prose
        .replace(LINK_DESTINATION_WITH_SPACES, (_all, url: string) => `](${url.replaceAll(' ', '%20')})`)
        .replace(SOURCE_BRACKET_LINK, (_all, colon: string, prefix: string, label: string, url: string) =>
            addFootnote(`来源${colon}${prefix}[${label}](${url})`, original, used, defs),
        )
        .replace(CARET_MARKDOWN_LINK, '$1')
        .replace(CARET_BARE_URL, '$1')
        .replace(WRAPPED_MARKDOWN_LINK, '$1')
        .replace(SOURCE_BRACKET, (_all, colon: string, body: string) =>
            addFootnote(`来源${colon}${body.trim()}`, original, used, defs),
        )
        .replace(INLINE_FOOTNOTE, (_all, body: string) => addFootnote(body, original, used, defs));
}

/** Turn `^[body]` into `[^inline-n]` plus a GFM definition. Leaves `[^id]` alone. */
export function rewriteInlineFootnotes(text: string): string {
    if (!text.includes('[') && !text.includes('^')) return text;

    const used = new Set<string>();
    const defs: string[] = [];
    const replaced = mapOutsideFences(text, (prose) => rewriteProse(prose, text, used, defs));

    if (defs.length === 0) return replaced === text ? text : replaced;
    return `${replaced.trimEnd()}\n\n${defs.join('\n')}\n`;
}
