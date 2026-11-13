/** The named entities Firefly APIs leave in plain-text fields. */
export const HTML_ENTITIES: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
};

function fromCodePoint(code: number): string | undefined {
    return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : undefined;
}

/** Decodes HTML-escaped text (`S&amp;P` → `S&P`); unknown entities are kept as-is. */
export function decodeHtmlEntities(text: string): string {
    return text.replace(/&(?:#x([\da-f]+)|#(\d+)|[a-z]+);/gi, (entity, hex?: string, dec?: string) => {
        if (hex) return fromCodePoint(Number.parseInt(hex, 16)) ?? entity;
        if (dec) return fromCodePoint(Number.parseInt(dec, 10)) ?? entity;
        return HTML_ENTITIES[entity.toLowerCase()] ?? entity;
    });
}
