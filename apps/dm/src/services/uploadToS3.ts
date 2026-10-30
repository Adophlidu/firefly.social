import { SUFFIX_NAMES } from '@dimensiondev/constants/computed';
import { FIREFLY_WORKER_HOST } from '@dimensiondev/constants/static';
import { blobToBase64 } from '@dimensiondev/utils/blobToBase64';
import { memoizePromiseWithTime } from '@dimensiondev/utils/memoizePromise';
import { s3Worker } from '@dimensiondev/workers-client';
import type { MediaToken } from '@dimensiondev/workers-s3';

import { getFireflyAuthHeaders } from '#/lib/auth.js';
import { getFireflyRootUrl } from '#/lib/fireflyApiRoot.js';

/**
 * Uploads DM attachments to S3 through the Firefly S3 worker. A native re-implementation of
 * apps/web's `services/uploadToS3.ts` stack: the worker RPC and the chunk protocol are identical,
 * only the media-token request differs — it authenticates with `@dimensiondev/auth` reading the
 * same-origin `firefly-state` session instead of apps/web's session/event plumbing.
 */

/** Files at or below this size go up in one base64 request; larger ones are chunked. */
const FIVE_MB = 5 * 1024 * 1024;
const CHUNK_SIZE = FIVE_MB;
/** How many chunk requests may be in flight at once. */
const MAX_CONCURRENT_CHUNKS = 4;
/** Matches the backend's own token lifetime; re-minting per attachment would be wasteful. */
const MEDIA_TOKEN_CACHE_SECONDS = 60 * 10;

const uploadedCache = new WeakMap<File, string | Promise<string>>();

interface UploadMediaTokenResponse {
    data?: MediaToken;
    error?: string | string[];
}

async function requestMediaToken(): Promise<MediaToken> {
    const response = await fetch(`${getFireflyRootUrl()}/v3/farcaster-hub/uploadMediaToken`, {
        headers: await getFireflyAuthHeaders(),
    });
    if (!response.ok) throw new Error(`Failed to request a media upload token (status ${response.status}).`);

    const json = (await response.json()) as UploadMediaTokenResponse;
    const error = Array.isArray(json.error) ? json.error[0] : json.error;
    if (error) throw new Error(error);
    if (!json.data) throw new Error('Failed to request a media upload token.');
    return json.data;
}

const getS3ConnectionConfig = memoizePromiseWithTime(requestMediaToken, () => 'getS3ConnectionConfig', {
    cacheTime: MEDIA_TOKEN_CACHE_SECONDS,
});

async function uploadByBase64(file: File, fileKey: string, mediaToken: MediaToken) {
    const response = await s3Worker.s3.upload.upload.$post({
        json: { file: await blobToBase64(file), fileKey, mediaToken },
    });
    if (!response.ok) throw new Error('Failed to upload file to S3.');

    const json = await response.json();
    if (!json.success) throw new Error('Failed to upload file to S3.');
    return json.data.url;
}

async function initChunkedUpload(options: { fileKey: string; contentType: string; mediaToken: MediaToken }) {
    const response = await s3Worker.s3['upload-chunk'].initiate.$post({ json: options });
    if (!response.ok) throw new Error('Failed to initiate S3 upload.');

    const json = await response.json();
    if (!json.success) throw new Error('Failed to initiate S3 upload.');
    return json.data;
}

async function uploadChunk(chunk: Blob, uploadId: string, partNumber: number, fileKey: string, token: MediaToken) {
    // Binary body plus custom headers: not expressible through the typed worker RPC, so this one
    // endpoint is called with a raw fetch (same as apps/web).
    const response = await fetch(`${FIREFLY_WORKER_HOST}/s3/upload-chunk/chunk`, {
        method: 'POST',
        body: chunk,
        headers: {
            'X-Upload-ID': uploadId,
            'X-Part-Number': `${partNumber}`,
            'X-File-Key': fileKey,
            'X-Media-Token': JSON.stringify(token),
        },
    });
    const json = (await response.json()) as { success: boolean; data: { etag: string; partNumber: number } };
    if (!json.success) throw new Error('Failed to upload chunk.');
    return { ETag: json.data.etag, PartNumber: json.data.partNumber };
}

/**
 * Uploads every 5 MB slice of `file`, at most {@link MAX_CONCURRENT_CHUNKS} at a time.
 *
 * A fixed pool of workers pulling from one shared cursor, rather than fire-and-forget tasks: a
 * rejected chunk propagates out of `Promise.all` (so the caller never completes an upload with a
 * missing part) and stops the pool from starting further chunks. Slices stay lazy `Blob`s, so a
 * large video is streamed by `fetch` instead of being buffered whole in memory.
 */
async function uploadChunks(file: File, uploadId: string, fileKey: string, token: MediaToken) {
    const chunkCount = Math.ceil(file.size / CHUNK_SIZE);
    const uploadedParts: Array<{ ETag: string; PartNumber: number }> = [];
    let nextIndex = 0;
    let hasFailed = false;

    async function runWorker() {
        while (!hasFailed && nextIndex < chunkCount) {
            const index = nextIndex;
            nextIndex += 1;
            const start = index * CHUNK_SIZE;

            try {
                const chunk = file.slice(start, start + CHUNK_SIZE);
                uploadedParts.push(await uploadChunk(chunk, uploadId, index + 1, fileKey, token));
            } catch (error) {
                hasFailed = true;
                throw error;
            }
        }
    }

    const workerCount = Math.min(MAX_CONCURRENT_CHUNKS, chunkCount);
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
    return uploadedParts.sort((a, b) => a.PartNumber - b.PartNumber);
}

async function completeChunkedUpload(
    uploadId: string,
    fileKey: string,
    parts: Array<{ ETag: string; PartNumber: number }>,
    mediaToken: MediaToken,
) {
    const response = await s3Worker.s3['upload-chunk'].complete.$post({
        json: { uploadId, fileKey, parts, mediaToken },
    });
    if (!response.ok) throw new Error('Failed to complete S3 upload.');

    const json = await response.json();
    if (!json.success) throw new Error('Failed to complete S3 upload.');
    return json.data.url;
}

async function upload(file: File, directory: string): Promise<string> {
    const mediaToken = await getS3ConnectionConfig();
    const suffix = SUFFIX_NAMES[file.type as keyof typeof SUFFIX_NAMES];
    const fileKey = `${directory}/${crypto.randomUUID()}.${suffix}`;

    if (file.size <= FIVE_MB) return uploadByBase64(file, fileKey, mediaToken);

    const { uploadId } = await initChunkedUpload({ fileKey, contentType: file.type, mediaToken });
    const parts = await uploadChunks(file, uploadId, fileKey, mediaToken);
    return completeChunkedUpload(uploadId, fileKey, parts, mediaToken);
}

/**
 * Uploads `file` once and returns its public URL. Repeat calls with the same File object reuse the
 * first upload (including while it is still in flight); a failure drops the entry so a retry can
 * upload again.
 */
export function uploadToS3(file: File, directory = 'dm'): Promise<string> {
    const cached = uploadedCache.get(file);
    if (cached) return Promise.resolve(cached);

    const promise = upload(file, directory.toLowerCase()).then(
        (url) => {
            uploadedCache.set(file, url);
            return url;
        },
        (error: unknown) => {
            uploadedCache.delete(file);
            throw error;
        },
    );

    uploadedCache.set(file, promise);
    return promise;
}
