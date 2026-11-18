/**
 * Parser for `@firefly/knowledge-card`. The payload carries the image and the
 * facts, copied by the model from tool results; re-validate everything.
 */

export interface KnowledgeCardFact {
    label: string;
    value: string;
}

export interface KnowledgeCardData {
    title: string;
    subtitle?: string;
    image?: { url: string; alt: string };
    facts: KnowledgeCardFact[];
    source?: string;
}

const MAX_URL = 2048;
const MAX_TITLE = 80;
const MAX_SUBTITLE = 120;
const MAX_ALT = 120;
const MAX_FACTS = 8;
const MAX_LABEL = 24;
const MAX_VALUE = 120;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, max: number): string | undefined {
    if (typeof value !== 'string') return undefined;
    const text = value.trim();
    if (!text) return undefined;
    return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** https only: the card never loads or links `http:`, `data:` or `javascript:` URLs. */
function toHttpsUrl(value: unknown): string | undefined {
    if (typeof value !== 'string' || value.length > MAX_URL) return undefined;
    try {
        return new URL(value).protocol === 'https:' ? value : undefined;
    } catch {
        return undefined;
    }
}

function toImage(value: unknown): KnowledgeCardData['image'] {
    if (!isPlainObject(value)) return undefined;
    const url = toHttpsUrl(value.url);
    if (!url) return undefined;
    return { url, alt: toText(value.alt, MAX_ALT) ?? '' };
}

function toFacts(value: unknown): KnowledgeCardFact[] {
    if (!Array.isArray(value)) return [];
    const facts: KnowledgeCardFact[] = [];
    for (const item of value) {
        if (facts.length >= MAX_FACTS) break;
        if (!isPlainObject(item)) continue;
        const label = toText(item.label, MAX_LABEL);
        const factValue = toText(item.value, MAX_VALUE);
        if (label && factValue) facts.push({ label, value: factValue });
    }
    return facts;
}

export function parseKnowledgeCardPayload(payload: Record<string, unknown>): KnowledgeCardData | null {
    const title = toText(payload.title, MAX_TITLE);
    if (!title) return null;
    return {
        title,
        subtitle: toText(payload.subtitle, MAX_SUBTITLE),
        image: toImage(payload.image),
        facts: toFacts(payload.facts),
        source: toHttpsUrl(payload.source),
    };
}
