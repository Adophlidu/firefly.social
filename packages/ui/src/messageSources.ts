import type { ChatMessagePart } from '#/chatToolTypes.js';
import { stripFireflyUiComments } from '#/fireflyUi.js';
import { markdownLinkView } from '#/markdownLinkView.js';
import { remoteImageUrl } from '#/markdownSafeUrl.js';
import { citationTurnsFromParts, rewriteSearchCitations } from '#/searchCitations.js';

export interface MessageSource {
    readonly url: string;
    /** Hostname without `www.`. */
    readonly hostname: string;
    readonly title: string;
    readonly description?: string;
}

// `[label](href "title")`, href optionally in angle brackets and allowed one level of
// balanced parentheses (`/wiki/Mercury_(planet)`). Images (`![…]`) are skipped by the caller.
const MARKDOWN_LINK = /(!?)\[([^\]\n]*)\]\(\s*(<[^>\n]+>|(?:[^()\s]|\([^()\s]*\))+)(?:\s+"([^"\n]*)")?\s*\)/g;
const BARE_URL = /https?:\/\/(?:[^\s<>"'`()[\]{}]|\([^\s<>"'`()]*\))+/g;

function hostnameOf(url: string): string {
    try {
        return new URL(url).hostname.replace(/^www\./i, '');
    } catch {
        return '';
    }
}

function httpUrl(raw: string): string | null {
    const url = remoteImageUrl(raw.trim().replace(/^<|>$/g, ''));
    return url && hostnameOf(url) ? url : null;
}

function stripCode(text: string): string {
    return text.replace(/```[\s\S]*?(?:```|$)/g, '\n').replace(/`[^`\n]*`/g, ' ');
}

/**
 * Every web link an assistant reply points at, in reading order: search
 * citations first (they carry a title and snippet), then markdown links,
 * then bare URLs. Deduplicated by URL; links inside code are ignored.
 */
export function collectMessageSources(parts: readonly ChatMessagePart[]): MessageSource[] {
    const raw = parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text)
        .join('\n\n');
    const { text, citations } = rewriteSearchCitations(raw, citationTurnsFromParts(parts));

    const sources: MessageSource[] = [];
    const seen = new Set<string>();
    const push = (source: MessageSource) => {
        if (seen.has(source.url)) return;
        seen.add(source.url);
        sources.push(source);
    };

    for (const citation of citations) {
        const url = httpUrl(citation.url);
        if (!url) continue;
        const hostname = hostnameOf(url);
        push({
            url,
            hostname,
            title: citation.title || hostname,
            ...(citation.description ? { description: citation.description } : {}),
        });
    }

    const prose = stripCode(stripFireflyUiComments(text));
    const withoutLinks = prose.replace(
        MARKDOWN_LINK,
        (_all, bang: string, label: string, href: string, title: string | undefined) => {
            const url = bang ? null : httpUrl(href);
            const view = url ? markdownLinkView(url, label, title ?? '') : null;
            if (url && view) {
                // Chip labels are the URL or host itself; the slug or host reads better.
                push({ url, hostname: view.hostname, title: view.previewTitle || view.hostname });
            }
            return ' ';
        },
    );

    for (const match of withoutLinks.match(BARE_URL) ?? []) {
        // Prose punctuation after a bare URL is not part of it.
        const url = httpUrl(match.replace(/[.,;:!?]+$/, ''));
        if (url) push({ url, hostname: hostnameOf(url), title: hostnameOf(url) });
    }

    return sources;
}

/** Re-validates sources received over postMessage; drops anything that isn't a plain http(s) link. */
export function parseMessageSources(value: unknown): MessageSource[] {
    if (!Array.isArray(value)) return [];
    const sources: MessageSource[] = [];
    const seen = new Set<string>();
    for (const item of value) {
        if (typeof item !== 'object' || item === null) continue;
        const { url: rawUrl, title, description } = item as Record<string, unknown>;
        const url = typeof rawUrl === 'string' ? httpUrl(rawUrl) : null;
        if (!url || seen.has(url)) continue;
        seen.add(url);
        const hostname = hostnameOf(url);
        sources.push({
            url,
            hostname,
            title: typeof title === 'string' && title.trim() ? title : hostname,
            ...(typeof description === 'string' && description ? { description } : {}),
        });
    }
    return sources;
}
