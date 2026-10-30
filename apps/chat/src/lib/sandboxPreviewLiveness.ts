import { isAllowedSandboxPreviewUrl } from '#/lib/sandboxPreview.js';

export type SandboxPreviewLiveness = 'live' | 'expired';

const expiredCache = new Set<string>();
const inflight = new Map<string, Promise<SandboxPreviewLiveness>>();

export function getCachedSandboxPreviewExpired(url: string): boolean {
    return expiredCache.has(url);
}

export function resetSandboxPreviewLivenessCache() {
    expiredCache.clear();
    inflight.clear();
}

function parseLivenessResponse(json: unknown): SandboxPreviewLiveness | null {
    if (typeof json !== 'object' || json === null) return null;
    const expired = (json as { expired?: unknown }).expired;
    if (expired === true) return 'expired';
    if (expired === false) return 'live';
    return null;
}

async function loadLiveness(url: string): Promise<SandboxPreviewLiveness> {
    const endpoint = `/chat-iframe/api/sandbox-preview?${new URLSearchParams({ url })}`;
    const response = await fetch(endpoint);
    if (!response.ok) return 'live';
    return parseLivenessResponse(await response.json()) ?? 'live';
}

/**
 * Head-check a sandbox preview URL via this app's own API (browser fetch to
 * `*.vercel.run` is opaque / CORS-blocked). Failed lookups are treated as
 * live so a blip does not hide a working preview. 410s are cached.
 */
export function fetchSandboxPreviewLiveness(url: string): Promise<SandboxPreviewLiveness> {
    if (expiredCache.has(url)) return Promise.resolve('expired');
    if (!isAllowedSandboxPreviewUrl(url)) return Promise.resolve('live');

    const pending = inflight.get(url);
    if (pending) return pending;

    const request = loadLiveness(url)
        .catch((): SandboxPreviewLiveness => 'live')
        .then((status) => {
            if (status === 'expired') expiredCache.add(url);
            return status;
        })
        .finally(() => {
            inflight.delete(url);
        });
    inflight.set(url, request);
    return request;
}

/**
 * Whether a folder-style preview URL serves the sandbox server's generated
 * file list instead of a page. Failed lookups count as a page.
 */
export async function fetchSandboxPreviewIsDirectoryListing(url: string): Promise<boolean> {
    if (!isAllowedSandboxPreviewUrl(url)) return false;

    try {
        const endpoint = `/chat-iframe/api/sandbox-preview?${new URLSearchParams({ url, listing: '1' })}`;
        const response = await fetch(endpoint);
        if (!response.ok) return false;
        const json: unknown = await response.json();
        return typeof json === 'object' && json !== null && (json as { listing?: unknown }).listing === true;
    } catch {
        return false;
    }
}
