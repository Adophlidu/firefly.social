import { afterEach, describe, expect, it, vi } from 'vitest';

import { EVE_HOST } from '#/constants.js';
import { parseArtifactAttachmentRef } from '#/lib/artifactHandoff.js';
import {
    type Artifact,
    artifactContentUrl,
    artifactOpensInTab,
    artifactPreviewKind,
    isAcceptedArtifactFile,
    listArtifacts,
    orderArtifactsWithUploads,
    parsePinnedArtifactContentUrl,
    sortArtifacts,
    uploadArtifact,
} from '#/lib/artifacts.js';

vi.mock('#/lib/auth.js', () => ({
    getAuthHeaders: vi.fn(async () => ({ Authorization: 'Bearer t' })),
}));

function artifact(overrides: Partial<Artifact>): Artifact {
    return {
        artifactId: 'a',
        title: 'A',
        source: 'chat',
        kind: 'text',
        mediaType: 'text/plain',
        filename: 'a.txt',
        sizeBytes: 1,
        latestVersion: 1,
        sessionId: null,
        createdAt: '2026-11-01T00:00:00Z',
        updatedAt: '2026-11-01T00:00:00Z',
        ...overrides,
    };
}

describe('listArtifacts', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('asks the library for one source and a page size', async () => {
        const fetchMock = vi.fn(async () => Response.json({ ok: true, artifacts: [] }));
        vi.stubGlobal('fetch', fetchMock);
        await listArtifacts({ sources: ['agent'], limit: 3 });
        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringMatching(/\/api\/artifacts\?source=agent&limit=3$/),
            expect.any(Object),
        );
    });
});

describe('isAcceptedArtifactFile', () => {
    it('takes what the library stores, by extension', () => {
        expect(isAcceptedArtifactFile('Report.PDF')).toBe(true);
        expect(isAcceptedArtifactFile('q3.xlsx')).toBe(true);
        expect(isAcceptedArtifactFile('page.htm')).toBe(true);
        expect(isAcceptedArtifactFile('old.doc')).toBe(false);
        expect(isAcceptedArtifactFile('config.yaml')).toBe(false);
        expect(isAcceptedArtifactFile('Makefile')).toBe(false);
    });
});

describe('artifactContentUrl', () => {
    it('pins a version when given one', () => {
        expect(artifactContentUrl('abc', 2)).toMatch(/\/api\/artifacts\/abc\/content\?version=2$/);
        expect(artifactContentUrl('abc')).toMatch(/\/api\/artifacts\/abc\/content$/);
    });
});

describe('artifactPreviewKind', () => {
    it('renders html as a page and leaves office files to download', () => {
        expect(artifactPreviewKind(artifact({ kind: 'html', mediaType: 'text/html', filename: 'a.html' }))).toBe(
            'html',
        );
        expect(artifactPreviewKind(artifact({ kind: 'image', mediaType: 'image/svg+xml', filename: 'a.svg' }))).toBe(
            'image',
        );
        expect(artifactPreviewKind(artifact({ kind: 'data', mediaType: 'application/json', filename: 'a.json' }))).toBe(
            'text',
        );
        expect(
            artifactPreviewKind(
                artifact({
                    kind: 'spreadsheet',
                    mediaType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    filename: 'q3.xlsx',
                }),
            ),
        ).toBeNull();
    });
});

describe('artifactOpensInTab', () => {
    it('only opens types that cannot run script on this origin', () => {
        expect(artifactOpensInTab('application/pdf')).toBe(true);
        expect(artifactOpensInTab('image/png')).toBe(true);
        expect(artifactOpensInTab('image/svg+xml')).toBe(false);
        expect(artifactOpensInTab('text/html')).toBe(false);
    });
});

describe('sortArtifacts', () => {
    const rows = [
        artifact({ artifactId: '1', title: 'beta', createdAt: '2026-11-02T00:00:00Z' }),
        artifact({ artifactId: '2', title: 'Alpha', createdAt: '2026-11-03T00:00:00Z' }),
        artifact({ artifactId: '3', title: 'item 10', createdAt: '2026-11-01T00:00:00Z' }),
        artifact({ artifactId: '4', title: 'item 9', createdAt: '2026-10-01T00:00:00Z' }),
    ];

    it('keeps the server order for last updated', () => {
        expect(sortArtifacts(rows, 'updated').map((row) => row.artifactId)).toEqual(['1', '2', '3', '4']);
    });

    it('sorts by creation, newest first', () => {
        expect(sortArtifacts(rows, 'created').map((row) => row.artifactId)).toEqual(['2', '1', '3', '4']);
    });

    it('sorts by name, case-insensitive and numeric-aware', () => {
        expect(sortArtifacts(rows, 'name', 'en').map((row) => row.title)).toEqual([
            'Alpha',
            'beta',
            'item 9',
            'item 10',
        ]);
    });
});

describe('orderArtifactsWithUploads', () => {
    const files = [artifact({ artifactId: '1', title: 'beta' }), artifact({ artifactId: '2', title: 'Alpha' })];
    const jobs = [{ filename: 'apple.txt' }];

    function labels(sort: 'updated' | 'created' | 'name') {
        return orderArtifactsWithUploads(jobs, files, sort, 'en').map((row) =>
            row.kind === 'upload' ? row.job.filename : row.artifact.title,
        );
    }

    it('keeps an upload in front for the newest-first orders', () => {
        expect(labels('updated')).toEqual(['apple.txt', 'beta', 'Alpha']);
        expect(labels('created')).toEqual(['apple.txt', 'beta', 'Alpha']);
    });

    it('weaves a filename into the name order the finished file will use', () => {
        const named = sortArtifacts(files, 'name', 'en');
        expect(
            orderArtifactsWithUploads(jobs, named, 'name', 'en').map((row) =>
                row.kind === 'upload' ? row.job.filename : row.artifact.title,
            ),
        ).toEqual(['Alpha', 'apple.txt', 'beta']);
    });
});

describe('parseArtifactAttachmentRef', () => {
    it('accepts a well-formed ref and rejects anything else', () => {
        const ref = { artifactId: 'q1Zr_abc', version: 2, filename: 'q3.xlsx', mediaType: 'application/x' };
        expect(parseArtifactAttachmentRef(ref)).toEqual(ref);
        expect(parseArtifactAttachmentRef({ ...ref, version: 0 })).toBeNull();
        expect(parseArtifactAttachmentRef({ ...ref, artifactId: '../x' })).toBeNull();
        expect(parseArtifactAttachmentRef({ ...ref, filename: '' })).toBeNull();
        expect(parseArtifactAttachmentRef('x')).toBeNull();
    });
});

describe('parsePinnedArtifactContentUrl', () => {
    it('reads a pinned content URL on the agent host only', () => {
        expect(parsePinnedArtifactContentUrl(artifactContentUrl('q1Zr_a', 3))).toEqual({
            artifactId: 'q1Zr_a',
            version: 3,
        });
        expect(parsePinnedArtifactContentUrl(artifactContentUrl('q1Zr_a'))).toBeNull();
        expect(parsePinnedArtifactContentUrl('https://evil.example/api/artifacts/a/content?version=1')).toBeNull();
        expect(parsePinnedArtifactContentUrl('data:image/png;base64,AA==')).toBeNull();
    });
});

class FakeXHR {
    static latest: FakeXHR | null = null;
    upload: { onprogress: ((event: ProgressEvent) => void) | null } = { onprogress: null };
    status = 0;
    responseText = '';
    method = '';
    url = '';
    headers: Record<string, string> = {};
    body: Document | XMLHttpRequestBodyInit | null = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;

    constructor() {
        FakeXHR.latest = this;
    }

    open(method: string, url: string) {
        this.method = method;
        this.url = url;
    }

    setRequestHeader(name: string, value: string) {
        this.headers[name] = value;
    }

    send(body?: Document | XMLHttpRequestBodyInit | null) {
        this.body = body ?? null;
    }
}

describe('uploadArtifact', () => {
    afterEach(() => {
        FakeXHR.latest = null;
        vi.unstubAllGlobals();
    });

    it('posts through fetch when the caller does not need progress', async () => {
        const fetchMock = vi.fn(async () => ({
            status: 200,
            json: async () => ({ ok: true, artifact: artifact({ filename: 'note.txt' }) }),
        }));
        vi.stubGlobal('fetch', fetchMock);
        const blob = new Blob(['hi'], { type: 'text/plain' });

        await expect(uploadArtifact(blob, { filename: 'note.txt', source: 'chat' })).resolves.toMatchObject({
            filename: 'note.txt',
        });

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/artifacts?source=chat&filename=note.txt`, {
            method: 'POST',
            headers: { Authorization: 'Bearer t', 'Content-Type': 'text/plain' },
            body: blob,
        });
    });

    it('reports byte progress and returns the artifact', async () => {
        vi.stubGlobal('XMLHttpRequest', FakeXHR);
        const progress: number[] = [];
        const blob = new Blob(['hello'], { type: 'text/plain' });
        const pending = uploadArtifact(blob, {
            filename: 'note.txt',
            source: 'library',
            onProgress: (fraction) => progress.push(fraction),
        });

        await vi.waitFor(() => expect(FakeXHR.latest?.url).toBeTruthy());
        const xhr = FakeXHR.latest!;
        xhr.upload.onprogress?.({ lengthComputable: true, loaded: 2, total: 4 } as ProgressEvent);
        xhr.status = 200;
        xhr.responseText = JSON.stringify({
            ok: true,
            artifact: artifact({ filename: 'note.txt', source: 'library' }),
        });
        xhr.onload?.();

        await expect(pending).resolves.toMatchObject({ filename: 'note.txt', source: 'library' });
        expect(progress).toEqual([0.5]);
        expect(xhr.method).toBe('POST');
        expect(xhr.url).toBe(`${EVE_HOST}/api/artifacts?source=library&filename=note.txt`);
        expect(xhr.headers).toMatchObject({ Authorization: 'Bearer t', 'Content-Type': 'text/plain' });
        expect(xhr.body).toBe(blob);
    });

    it('turns a rejected upload into an ApiError with the status', async () => {
        vi.stubGlobal('XMLHttpRequest', FakeXHR);
        const pending = uploadArtifact(new Blob(['x'], { type: 'text/plain' }), {
            filename: 'note.txt',
            source: 'library',
            onProgress: () => undefined,
        });

        await vi.waitFor(() => expect(FakeXHR.latest).not.toBeNull());
        const xhr = FakeXHR.latest!;
        xhr.status = 415;
        xhr.responseText = JSON.stringify({ ok: false, error: 'unsupported' });
        xhr.onload?.();

        await expect(pending).rejects.toMatchObject({ name: 'ApiError', status: 415 });
    });
});
