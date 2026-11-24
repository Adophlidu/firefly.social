import { type ChatFilePreviewKind, chatFilePreviewKind } from '@dimensiondev/ui/chatFilePreview';
import { saveBlobAs } from '@dimensiondev/ui/sandboxFiles';

import { EVE_HOST } from '#/constants.js';
import { ApiError, apiFetch } from '#/lib/api.js';
import { getAuthHeaders } from '#/lib/auth.js';
import { PRIVATE_SESSION_HEADER } from '#/lib/incognito.js';

/** Where a file came from. Unknown values are user files; the list is expected to grow. */
export type ArtifactSource = 'chat' | 'library' | 'agent';

export const ARTIFACT_KINDS = [
    'image',
    'pdf',
    'spreadsheet',
    'document',
    'presentation',
    'html',
    'text',
    'data',
] as const;

type ArtifactKind = (typeof ARTIFACT_KINDS)[number];

/** Kinds the agent adds later, grouped so the type filter can still select them. */
export const ARTIFACT_OTHER_KIND = 'other';

const MS_PER_DAY = 86_400_000;

export interface Artifact {
    readonly artifactId: string;
    readonly title: string;
    readonly source: ArtifactSource | (string & {});
    readonly kind: ArtifactKind | (string & {});
    readonly mediaType: string;
    /** Of the latest version. */
    readonly filename: string;
    readonly sizeBytes: number;
    readonly latestVersion: number;
    readonly sessionId: string | null;
    /** The latest version's WebP preview as a data URL. Null for kinds without one, or until the agent draws it. */
    readonly thumbnail?: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
}

/** What opening or downloading one version of a file needs; a `save_artifact` result carries it too. */
export type ArtifactFileRef = Pick<
    Artifact,
    'artifactId' | 'title' | 'kind' | 'mediaType' | 'filename' | 'latestVersion'
>;

export interface ArtifactsPage {
    readonly artifacts: Artifact[];
    /** Present when another page exists; pass it back as `cursor`. */
    readonly nextCursor?: string;
}

/** The agent's per-version upload cap. */
export const MAX_ARTIFACT_BYTES = 25 * 1024 * 1024;

// What the agent stores; anything else is a 415. HEIC never gets here: the composer re-encodes it as JPEG.
const ACCEPTED_EXTENSIONS = new Set([
    'png',
    'jpg',
    'jpeg',
    'gif',
    'webp',
    'svg',
    'pdf',
    'xlsx',
    'xls',
    'csv',
    'docx',
    'pptx',
    'html',
    'htm',
    'md',
    'markdown',
    'txt',
    'json',
]);

/** `accept` for a file input that only offers what the library stores. */
export const ARTIFACT_ACCEPT = [...ACCEPTED_EXTENSIONS].map((ext) => `.${ext}`).join(',');

export function isAcceptedArtifactFile(filename: string): boolean {
    const ext = filename.includes('.') ? filename.split('.').pop()?.toLowerCase() : undefined;
    return !!ext && ACCEPTED_EXTENSIONS.has(ext);
}

export function listArtifacts(options: {
    sources?: readonly ArtifactSource[];
    q?: string;
    cursor?: string;
    limit?: number;
}): Promise<ArtifactsPage> {
    const params = new URLSearchParams();
    if (options.sources?.length) params.set('source', options.sources.join(','));
    if (options.q) params.set('q', options.q);
    // Each row carries its thumbnail inline, so the agent's own page size (30) is the default.
    if (options.limit) params.set('limit', String(options.limit));
    if (options.cursor) params.set('cursor', options.cursor);
    return apiFetch(`/api/artifacts?${params.toString()}`);
}

export async function uploadArtifact(
    file: Blob,
    options: {
        filename: string;
        source: 'chat' | 'library';
        /** An incognito composer's upload: never listed, deleted with the chat. */
        isPrivate?: boolean;
        /** Byte progress, 0 to 1. */
        onProgress: (fraction: number) => void;
        /** Aborting rejects with an `AbortError`. */
        signal?: AbortSignal;
    },
): Promise<Artifact> {
    const params = new URLSearchParams({ source: options.source, filename: options.filename });
    const path = `/api/artifacts?${params.toString()}`;
    const privateHeaders: Record<string, string> = options.isPrivate ? { [PRIVATE_SESSION_HEADER]: '1' } : {};
    const headers = { ...(await getAuthHeaders()), ...privateHeaders };
    const { artifact } = await postArtifact<{ artifact: Artifact }>(
        path,
        file,
        headers,
        options.onProgress,
        options.signal,
    );
    return artifact;
}

export interface ArtifactVersionUpload {
    readonly artifact: Artifact;
    /** False when the bytes equal the latest version's; nothing new was stored. */
    readonly created: boolean;
}

/** Stores `file` as the artifact's next version; its title and source stay. */
export async function uploadArtifactVersion(
    artifactId: string,
    file: Blob,
    options: {
        filename: string;
        /** Byte progress, 0 to 1. */
        onProgress?: (fraction: number) => void;
        signal?: AbortSignal;
    },
): Promise<ArtifactVersionUpload> {
    const params = new URLSearchParams({ filename: options.filename });
    const path = `/api/artifacts/${encodeURIComponent(artifactId)}/versions?${params.toString()}`;
    const { artifact, created } = await postArtifact<{ artifact: Artifact; created: boolean }>(
        path,
        file,
        await getAuthHeaders(),
        options.onProgress ?? (() => undefined),
        options.signal,
    );
    return { artifact, created };
}

function parseUploadResponse<T>(status: number, text: string): T {
    let body: unknown;
    try {
        body = JSON.parse(text);
    } catch {
        throw new Error(`Request failed (${status})`);
    }

    if (typeof body !== 'object' || body === null || !('ok' in body)) {
        throw new Error(`Request failed (${status})`);
    }
    const result = body as ({ ok: true } & T) | { ok: false; error: string };
    if (!result.ok) throw new ApiError(result.error, status);
    return result;
}

/** XHR for `upload.onprogress`, which fetch does not expose. */
function postArtifact<T>(
    path: string,
    file: Blob,
    headers: Readonly<Record<string, string>>,
    onProgress: (fraction: number) => void,
    signal?: AbortSignal,
): Promise<T> {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) {
            reject(new DOMException('Upload aborted', 'AbortError'));
            return;
        }
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${EVE_HOST}${path}`);

        for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);

        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
        xhr.upload.onprogress = (event) => {
            if (!event.lengthComputable || event.total <= 0) return;
            onProgress(Math.min(1, event.loaded / event.total));
        };
        xhr.onload = () => {
            try {
                resolve(parseUploadResponse<T>(xhr.status, xhr.responseText));
            } catch (error) {
                reject(error);
            }
        };
        xhr.onerror = () => reject(new Error('Request failed'));
        xhr.onabort = () => reject(new DOMException('Upload aborted', 'AbortError'));
        signal?.addEventListener('abort', () => xhr.abort(), { once: true });
        xhr.send(file);
    });
}

export async function renameArtifact(artifactId: string, title: string): Promise<Artifact> {
    const { artifact } = await apiFetch<{ artifact: Artifact }>(`/api/artifacts/${encodeURIComponent(artifactId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ title }),
    });
    return artifact;
}

export async function deleteArtifact(artifactId: string): Promise<void> {
    await apiFetch(`/api/artifacts/${encodeURIComponent(artifactId)}`, { method: 'DELETE' });
}

/**
 * The URL a chat file part points at. eve resolves it from the caller's library
 * in-process, so it carries no credential. Without `version` the latest is sent.
 */
export function artifactContentUrl(artifactId: string, version?: number): string {
    const base = `${EVE_HOST}/api/artifacts/${encodeURIComponent(artifactId)}/content`;
    return version ? `${base}?version=${version}` : base;
}

const CACHE_NAME = 'firefly-artifacts';
// Cache Storage is missing outside secure contexts; the page's lifetime is the next best thing.
// Capped (least recently used out) so a long session does not hold every artifact it opened.
const MEMORY_CACHE_MAX_ENTRIES = 20;
const memoryCache = new Map<string, Blob>();

function rememberBlob(url: string, blob: Blob) {
    memoryCache.delete(url);
    memoryCache.set(url, blob);
    while (memoryCache.size > MEMORY_CACHE_MAX_ENTRIES) {
        const oldest = memoryCache.keys().next().value;
        if (oldest === undefined) break;
        memoryCache.delete(oldest);
    }
}

/** A version's bytes never change, so each one is fetched once and kept in this browser. */
export async function getArtifactBlob(artifact: Pick<Artifact, 'artifactId' | 'latestVersion'>): Promise<Blob> {
    const url = artifactContentUrl(artifact.artifactId, artifact.latestVersion);
    const remembered = memoryCache.get(url);
    if (remembered) {
        rememberBlob(url, remembered);
        return remembered;
    }

    const cache = typeof caches === 'undefined' ? null : await caches.open(CACHE_NAME).catch(() => null);
    const cached = await cache?.match(url);
    if (cached) {
        const blob = await cached.blob();
        rememberBlob(url, blob);
        return blob;
    }

    const response = await fetch(url, { headers: await getAuthHeaders() });
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    const blob = await response.blob();
    rememberBlob(url, blob);
    // Over quota or private mode: the memory copy still serves this page.
    void cache?.put(url, new Response(blob, { headers: { 'content-type': blob.type } })).catch(() => undefined);
    return blob;
}

/** How the host viewer shows an artifact, or null when it only downloads. */
export function artifactPreviewKind(
    artifact: Pick<Artifact, 'kind' | 'mediaType' | 'filename'>,
): ChatFilePreviewKind | null {
    if (artifact.kind === 'html') return 'html';
    return chatFilePreviewKind(artifact.mediaType, artifact.filename);
}

const RASTER_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

/** Only PDFs and raster images are safe as a top-level document on this origin; SVG and HTML run script. */
export function artifactOpensInTab(mediaType: string): boolean {
    return mediaType === 'application/pdf' || RASTER_IMAGE_TYPES.has(mediaType);
}

export async function downloadArtifact(artifact: ArtifactFileRef): Promise<void> {
    saveBlobAs(await getArtifactBlob(artifact), artifact.filename);
}

const objectUrls = new Map<string, Promise<string>>();

/** One object URL per version for the page's life; the host viewer may still be reading it. */
export function getArtifactVersionObjectUrl(ref: {
    artifactId: string;
    version: number;
    mediaType: string;
}): Promise<string> {
    const key = `${ref.artifactId}@${ref.version}`;
    const existing = objectUrls.get(key);
    if (existing) return existing;
    const pending = getArtifactBlob({ artifactId: ref.artifactId, latestVersion: ref.version }).then((blob) =>
        URL.createObjectURL(new Blob([blob], { type: ref.mediaType })),
    );
    objectUrls.set(key, pending);
    pending.catch(() => objectUrls.delete(key));
    return pending;
}

function getArtifactObjectUrl(artifact: ArtifactFileRef): Promise<string> {
    return getArtifactVersionObjectUrl({
        artifactId: artifact.artifactId,
        version: artifact.latestVersion,
        mediaType: artifact.mediaType,
    });
}

/** Opens a library file the way the Artifacts page does: host preview, a new tab, or a download. */
export async function presentArtifact(
    artifact: ArtifactFileRef,
    options: {
        /** Embedded chat asks the host to preview; a standalone tab opens or downloads. */
        embedded: boolean;
        preview: (file: { url: string; filename: string; kind: ChatFilePreviewKind }) => void;
    },
): Promise<void> {
    const previewKind = artifactPreviewKind(artifact);
    if (options.embedded && previewKind) {
        options.preview({
            url: await getArtifactObjectUrl(artifact),
            filename: artifact.title,
            kind: previewKind,
        });
        return;
    }
    if (artifactOpensInTab(artifact.mediaType)) {
        window.open(await getArtifactObjectUrl(artifact), '_blank', 'noopener,noreferrer');
        return;
    }
    await downloadArtifact(artifact);
}

const PINNED_CONTENT_URL = /\/api\/artifacts\/([\w-]{1,64})\/content\?version=(\d+)$/;

/** The artifact a chat file part points at, when it is a pinned library URL on this app's agent host. */
export function parsePinnedArtifactContentUrl(url: string): { artifactId: string; version: number } | null {
    if (!url.startsWith(`${EVE_HOST}/`)) return null;
    const match = PINNED_CONTENT_URL.exec(url);
    if (!match) return null;
    return { artifactId: match[1]!, version: Number(match[2]) };
}

function isKnownArtifactKind(kind: string): kind is ArtifactKind {
    return (ARTIFACT_KINDS as readonly string[]).includes(kind);
}

/** The type-filter value for a file. Unknown kinds share one bucket. */
function artifactFilterKind(kind: string): ArtifactKind | typeof ARTIFACT_OTHER_KIND {
    return isKnownArtifactKind(kind) ? kind : ARTIFACT_OTHER_KIND;
}

export type ArtifactSort = 'updated' | 'created' | 'name';

/** How far back the creation filter reaches. `any` leaves the list alone. */
export type ArtifactCreatedWithin = 'any' | 'day' | 'week' | 'month' | 'year';

export interface ArtifactFilters {
    /** Empty means every type. Values are known kinds or `other`. */
    readonly kinds: readonly string[];
    readonly createdWithin: ArtifactCreatedWithin;
}

export function isArtifactFilterActive(filters: ArtifactFilters): boolean {
    return filters.kinds.length > 0 || filters.createdWithin !== 'any';
}

function createdWithinDays(within: Exclude<ArtifactCreatedWithin, 'any'>): number {
    switch (within) {
        case 'day':
            return 0;
        case 'week':
            return 6;
        case 'month':
            return 29;
        case 'year':
            return 364;
    }
}

/** Calendar windows in the local timezone: today, and the 7, 30, or 365 days ending today. */
export function artifactMatchesCreatedWithin(createdAt: string, within: ArtifactCreatedWithin, now: Date): boolean {
    if (within === 'any') return true;
    const created = Date.parse(createdAt);
    if (Number.isNaN(created)) return false;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return created >= start - createdWithinDays(within) * MS_PER_DAY;
}

function artifactMatchesFilters(
    artifact: Pick<Artifact, 'kind' | 'createdAt'>,
    filters: ArtifactFilters,
    now: Date,
): boolean {
    if (filters.kinds.length > 0 && !filters.kinds.includes(artifactFilterKind(artifact.kind))) return false;
    return artifactMatchesCreatedWithin(artifact.createdAt, filters.createdWithin, now);
}

/**
 * Kind and creation filters apply to rows already loaded. The list API only
 * searches and pages, same as the sorts other than last updated.
 */
export function filterArtifacts(
    artifacts: readonly Artifact[],
    filters: ArtifactFilters,
    now = new Date(),
): readonly Artifact[] {
    if (!isArtifactFilterActive(filters)) return artifacts;
    return artifacts.filter((artifact) => artifactMatchesFilters(artifact, filters, now));
}

/** Counts for the type submenu. Known kinds stay listed at zero; `other` appears only when present. */
export function countArtifactKinds(
    artifacts: readonly Artifact[],
    createdWithin: ArtifactCreatedWithin,
    now = new Date(),
): ReadonlyMap<string, number> {
    const counts = new Map<string, number>(ARTIFACT_KINDS.map((kind) => [kind, 0]));
    for (const artifact of artifacts) {
        if (!artifactMatchesCreatedWithin(artifact.createdAt, createdWithin, now)) continue;
        const kind = artifactFilterKind(artifact.kind);
        counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }

    return counts;
}

/** The agent lists by last update; the other orders apply to the rows loaded so far. */
export function sortArtifacts(artifacts: readonly Artifact[], sort: ArtifactSort, locale?: string): Artifact[] {
    if (sort === 'updated') return [...artifacts];
    if (sort === 'created') {
        return [...artifacts].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true });
    return [...artifacts].sort((a, b) => collator.compare(a.title, b.title));
}

export type ArtifactLibraryRow<T> =
    | { readonly kind: 'upload'; readonly job: T }
    | { readonly kind: 'file'; readonly artifact: Artifact };

/**
 * Puts each in-progress upload where the finished file will land, so removing it does not shift the list.
 * `artifacts` is already in `sort` order. A new file is the newest, so it leads the updated and created
 * orders. Name order uses the filename, which the library stores as the title.
 */
export function orderArtifactsWithUploads<T extends { readonly filename: string }>(
    jobs: readonly T[],
    artifacts: readonly Artifact[],
    sort: ArtifactSort,
    locale?: string,
): Array<ArtifactLibraryRow<T>> {
    if (sort !== 'name') {
        return [
            ...jobs.map((job) => ({ kind: 'upload' as const, job })),
            ...artifacts.map((artifact) => ({ kind: 'file' as const, artifact })),
        ];
    }
    const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true });
    const rows: Array<ArtifactLibraryRow<T>> = artifacts.map((artifact) => ({ kind: 'file', artifact }));
    const pending = [...jobs].sort((a, b) => collator.compare(a.filename, b.filename));
    for (const job of pending) {
        const index = rows.findIndex((item) => {
            const name = item.kind === 'file' ? item.artifact.title : item.job.filename;
            return collator.compare(job.filename, name) < 0;
        });
        rows.splice(index === -1 ? rows.length : index, 0, { kind: 'upload', job });
    }

    return rows;
}
