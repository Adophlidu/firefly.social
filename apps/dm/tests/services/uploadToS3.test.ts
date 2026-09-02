/// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { uploadToS3 } from '#/services/uploadToS3.js';

const { initiate, complete, upload } = vi.hoisted(() => ({
    initiate: vi.fn(),
    complete: vi.fn(),
    upload: vi.fn(),
}));

vi.mock('@dimensiondev/workers-client', () => ({
    s3Worker: {
        s3: {
            upload: { upload: { $post: upload } },
            'upload-chunk': { initiate: { $post: initiate }, complete: { $post: complete } },
        },
    },
}));

vi.mock('#/lib/auth.js', () => ({ getFireflyAuthHeaders: () => Promise.resolve({}) }));

const FIVE_MB = 5 * 1024 * 1024;

/** A file large enough to take the chunked path: three 5 MB parts. */
function createLargeFile(name: string) {
    return new File([new Uint8Array(FIVE_MB * 2 + 1024)], name, { type: 'video/mp4' });
}

/**
 * Six parts — more than the four-way concurrency limit — so the upload has to recycle a worker
 * slot mid-flight. That is the path where a rejected chunk used to be dropped: it left the pending
 * set before anything awaited it.
 */
function createPooledFile(name: string) {
    return new File([new Uint8Array(FIVE_MB * 5 + 1024)], name, { type: 'video/mp4' });
}

function mockMediaToken() {
    vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ data: { token: 'media' } }) })),
    );
}

beforeEach(() => {
    initiate.mockResolvedValue({ ok: true, json: () => Promise.resolve({ success: true, data: { uploadId: 'u1' } }) });
    complete.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, data: { url: 'https://cdn.example/video.mp4' } }),
    });
    mockMediaToken();
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe('uploadToS3 chunked uploads', () => {
    test('rejects when a chunk fails, even while its siblings succeed, and never completes the upload', async () => {
        const chunkFetch = vi.fn((url: string, init?: RequestInit) => {
            if (!url.endsWith('/s3/upload-chunk/chunk')) {
                return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: { token: 'media' } }) });
            }

            const headers = init?.headers as Record<string, string>;
            const partNumber = Number(headers['X-Part-Number']);
            // Part 2 rejects a tick later than its siblings settle, so anything waiting on "the
            // first chunk to finish" sees a fulfilled one and the rejection has to be caught
            // elsewhere — precisely the case that used to lose it.
            if (partNumber === 2) {
                return new Promise((_resolve, reject) => {
                    setTimeout(() => reject(new Error('chunk 2 exploded')), 5);
                });
            }
            return Promise.resolve({
                ok: true,
                json: () => Promise.resolve({ success: true, data: { etag: `etag-${partNumber}`, partNumber } }),
            });
        });
        vi.stubGlobal('fetch', chunkFetch);

        await expect(uploadToS3(createPooledFile('a.mp4'), 'dm')).rejects.toThrow('chunk 2 exploded');
        expect(complete).not.toHaveBeenCalled();
    });

    test('reports a chunk the worker rejects in its response body', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn((url: string) =>
                url.endsWith('/s3/upload-chunk/chunk')
                    ? Promise.resolve({ ok: true, json: () => Promise.resolve({ success: false }) })
                    : Promise.resolve({ ok: true, json: () => Promise.resolve({ data: { token: 'media' } }) }),
            ),
        );

        await expect(uploadToS3(createLargeFile('b.mp4'), 'dm')).rejects.toThrow('Failed to upload chunk.');
        expect(complete).not.toHaveBeenCalled();
    });

    test('completes with every part, ordered, when all chunks succeed', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn((url: string, init?: RequestInit) => {
                if (!url.endsWith('/s3/upload-chunk/chunk')) {
                    return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: { token: 'media' } }) });
                }

                const headers = init?.headers as Record<string, string>;
                const partNumber = Number(headers['X-Part-Number']);
                return Promise.resolve({
                    ok: true,
                    json: () => Promise.resolve({ success: true, data: { etag: `etag-${partNumber}`, partNumber } }),
                });
            }),
        );

        await expect(uploadToS3(createLargeFile('c.mp4'), 'dm')).resolves.toBe('https://cdn.example/video.mp4');
        expect(complete).toHaveBeenCalledTimes(1);
        expect(complete.mock.calls[0][0].json.parts).toEqual([
            { ETag: 'etag-1', PartNumber: 1 },
            { ETag: 'etag-2', PartNumber: 2 },
            { ETag: 'etag-3', PartNumber: 3 },
        ]);
    });

    test('streams each chunk as a lazy slice instead of buffering the whole file', async () => {
        const bodies: unknown[] = [];
        vi.stubGlobal(
            'fetch',
            vi.fn((url: string, init?: RequestInit) => {
                if (!url.endsWith('/s3/upload-chunk/chunk')) {
                    return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: { token: 'media' } }) });
                }

                bodies.push(init?.body);
                const headers = init?.headers as Record<string, string>;
                const partNumber = Number(headers['X-Part-Number']);
                return Promise.resolve({
                    ok: true,
                    json: () => Promise.resolve({ success: true, data: { etag: `etag-${partNumber}`, partNumber } }),
                });
            }),
        );

        await uploadToS3(createLargeFile('d.mp4'), 'dm');

        expect(bodies).toHaveLength(3);

        for (const body of bodies) expect(body).toBeInstanceOf(Blob);

        expect((bodies[0] as Blob).size).toBe(FIVE_MB);
        expect((bodies[2] as Blob).size).toBe(1024);
    });
});
