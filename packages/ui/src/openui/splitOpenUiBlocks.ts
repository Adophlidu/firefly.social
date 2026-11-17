/** Fence info-string of an OpenUI program embedded in a markdown reply. */
const OPENUI_FENCE_LANGUAGE = 'openui-lang';

export type OpenUiSegment =
    | { readonly type: 'markdown'; readonly key: number; readonly text: string }
    | {
          readonly type: 'openui';
          /** Source offset of the opening fence; stable while the reply streams. */
          readonly key: number;
          readonly program: string;
          /** False while the closing fence has not streamed in yet. */
          readonly closed: boolean;
      };

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/;

function closesFence(line: string, marker: string): boolean {
    // Four or more spaces make the line code inside the fence, not its end.
    if (/^ {4,}|^\t/.test(line)) return false;
    const trimmed = line.trim();
    if (trimmed.length < marker.length) return false;

    for (const char of trimmed) {
        if (char !== marker[0]) return false;
    }

    return true;
}

/**
 * True for a last, still-growing line that can become the opening fence
 * (` ``` `, ` ```open `, …). Markdown would render it as an empty code block
 * for a few chunks, so the streaming split holds it back.
 */
function isPendingOpener(line: string): boolean {
    const trimmed = line.trimStart();
    if (line.length - trimmed.length > 3 || trimmed.length < 3) return false;
    return `\`\`\`${OPENUI_FENCE_LANGUAGE}`.startsWith(trimmed.trimEnd());
}

/**
 * Split a reply into markdown prose and OpenUI programs. Every
 * ` ```openui-lang ` fence is its own program: OpenUI's `Renderer` merges all
 * fences of one text into a single program, so the split happens here and each
 * block gets its own renderer. A fence inside another code fence is prose.
 */
export function splitOpenUiBlocks(source: string, streaming = false): OpenUiSegment[] {
    const segments: OpenUiSegment[] = [];
    let proseStart = 0;
    let offset = 0;
    // The fence being read: an OpenUI program, or any other code block to skip over.
    let open: { marker: string; start: number; bodyStart: number; openui: boolean } | null = null;

    const pushProse = (end: number) => {
        const text = source.slice(proseStart, end);
        if (text.trim() !== '') segments.push({ type: 'markdown', key: proseStart, text });
    };

    const lines = source.split('\n');
    for (const [index, line] of lines.entries()) {
        const lineStart = offset;
        const isLast = index === lines.length - 1;
        offset += line.length + (isLast ? 0 : 1);

        if (open) {
            if (!closesFence(line, open.marker)) continue;
            if (open.openui) {
                pushProse(open.start);
                segments.push({
                    type: 'openui',
                    key: open.start,
                    program: source.slice(open.bodyStart, lineStart),
                    closed: true,
                });
                proseStart = offset;
            }
            open = null;
            continue;
        }

        const match = FENCE_OPEN.exec(line);
        if (!match) continue;
        // The last line of a streaming reply has no newline yet: its info-string may still grow.
        if (isLast && streaming) continue;
        const marker = match[1] ?? '```';
        open = { marker, start: lineStart, bodyStart: offset, openui: match[2] === OPENUI_FENCE_LANGUAGE };
    }

    if (open?.openui) {
        pushProse(open.start);
        segments.push({ type: 'openui', key: open.start, program: source.slice(open.bodyStart), closed: false });
        return segments;
    }

    let end = source.length;
    const lastLine = lines.at(-1) ?? '';
    if (streaming && !open && isPendingOpener(lastLine)) end -= lastLine.length;
    pushProse(end);
    return segments;
}

/** True when the reply carries at least one OpenUI program. */
export function hasOpenUiBlock(source: string): boolean {
    return source.includes(`\`\`\`${OPENUI_FENCE_LANGUAGE}`);
}

/**
 * True when the reply belongs to the OpenUI pipeline. While it streams, that
 * includes a last line still growing into the first opening fence, so the
 * prose does not flash an empty code block and then remount.
 */
export function isOpenUiReply(source: string, streaming = false): boolean {
    if (hasOpenUiBlock(source)) return true;
    if (!streaming) return false;
    const lastLine = source.slice(source.lastIndexOf('\n') + 1);
    // `` ``` `` alone opens any code block; wait for the first letter of the language.
    return lastLine.trim().length > 3 && isPendingOpener(lastLine);
}

/**
 * Drop OpenUI programs from text meant to be read as prose (the clipboard, a
 * notification). A reply without one is returned as it is.
 */
export function stripOpenUiBlocks(source: string): string {
    if (!hasOpenUiBlock(source)) return source;
    return splitOpenUiBlocks(source)
        .filter((segment) => segment.type === 'markdown')
        .map((segment) => segment.text.trim())
        .join('\n\n');
}

/** True when one of the reply's programs calls `component`. */
export function openUiCallsComponent(source: string, component: string): boolean {
    if (!hasOpenUiBlock(source)) return false;
    const call = new RegExp(`(?<![\\w$])${component}\\(`);
    return splitOpenUiBlocks(source).some((segment) => segment.type === 'openui' && call.test(segment.program));
}
