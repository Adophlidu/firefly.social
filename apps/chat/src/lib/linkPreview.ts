import { FIREFLY_WORKER_HOST } from '@dimensiondev/constants/static';
import type { MarkdownLinkView } from '@dimensiondev/ui/markdownLinkView';

export interface LinkPreview {
    url: string;
    host: string;
    title: string;
    description: string;
}

const cache = new Map<string, LinkPreview>();
const inflight = new Map<string, Promise<LinkPreview | null>>();

export function getCachedLinkPreview(href: string): LinkPreview | null {
    return cache.get(href) ?? null;
}

export function resetLinkPreviewCache() {
    cache.clear();
    inflight.clear();
}

function isString(value: unknown): value is string {
    return typeof value === 'string';
}

export function parseLinkPreviewResponse(json: unknown): LinkPreview | null {
    if (typeof json !== 'object' || json === null) return null;
    const body = json as { success?: unknown; data?: unknown };
    if (body.success !== true || typeof body.data !== 'object' || body.data === null) return null;

    const data = body.data as Record<string, unknown>;
    if (!isString(data.url) || !isString(data.host)) return null;

    return {
        url: data.url,
        host: data.host,
        title: isString(data.title) ? data.title : '',
        description: isString(data.description) ? data.description : '',
    };
}

/**
 * Prefer worker metadata when present; keep the local slug/label fallback
 * when the worker returns empty fields or only a host.
 */
export function overlayLinkPreview(view: MarkdownLinkView, fetched: LinkPreview | null): MarkdownLinkView {
    if (fetched === null) return view;

    const previewTitle = fetched.title || view.previewTitle;
    let previewDescription = view.previewDescription;
    if (fetched.description) previewDescription = fetched.description;
    else if (fetched.title) previewDescription = undefined;

    return {
        ...view,
        previewTitle,
        previewDescription,
        previewHost: fetched.host || view.previewHost,
    };
}

async function loadLinkPreview(href: string): Promise<LinkPreview | null> {
    try {
        const endpoint = new URL('/link-preview', FIREFLY_WORKER_HOST);
        endpoint.searchParams.set('link', href);
        const response = await fetch(endpoint);
        if (!response.ok) return null;
        return parseLinkPreviewResponse(await response.json());
    } catch {
        return null;
    }
}

export function fetchLinkPreview(href: string): Promise<LinkPreview | null> {
    const cached = cache.get(href);
    if (cached) return Promise.resolve(cached);

    const pending = inflight.get(href);
    if (pending) return pending;

    const request = loadLinkPreview(href)
        .then((result) => {
            if (result) cache.set(href, result);
            return result;
        })
        .finally(() => {
            inflight.delete(href);
        });
    inflight.set(href, request);
    return request;
}
