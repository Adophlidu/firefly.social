import type { Document, Inline, ParagraphBlock } from '#/schema.js';

export interface ParsePlaintextOptions {
    /**
     * Treat a single newline as a hard break (`remark-breaks` semantics). Posts
     * want this; set `false` to fold single newlines into spaces.
     */
    hardBreaks?: boolean;
}

function normalize(source: string): string {
    return source
        .replace(/\r\n?/g, '\n')
        .replace(/\n[ \t]*\n[ \t]*\n+/g, '\n\n')
        .replace(/[ \t]+$/gm, '')
        .trim();
}

function paragraph(text: string, hardBreaks: boolean): ParagraphBlock {
    const children: Inline[] = [];
    const lines = hardBreaks ? text.split('\n') : [text.replace(/\n/g, ' ')];
    lines.forEach((line, index) => {
        if (index > 0) children.push({ type: 'break' });
        if (line !== '') children.push({ type: 'text', value: line });
    });
    if (!children.length) children.push({ type: 'text', value: '' });
    return { type: 'paragraph', children };
}

/**
 * Parse a plaintext social post (Farcaster / Lens / Bsky / Twitter) — NOT markdown.
 * Blank lines separate paragraphs; single newlines are hard breaks by default.
 * No `*emphasis*`, `# heading`, or `1.` list parsing — that mangling is exactly
 * what the current post pipeline fights with DisableItalicPlugin & friends.
 * Entities are added afterwards by {@link detectEntities}.
 */
export function parsePlaintext(source: string, options: ParsePlaintextOptions = {}): Document {
    const hardBreaks = options.hardBreaks ?? true;
    const normalized = normalize(source);
    if (!normalized) return { blocks: [] };
    return {
        blocks: normalized.split(/\n{2,}/).map((chunk) => paragraph(chunk, hardBreaks)),
    };
}
