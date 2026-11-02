import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    collectFileWriteSignature,
    collectSandboxPreviews,
    extractSandboxPreview,
    findSandboxPreviewMessageId,
    isAllowedSandboxPreviewUrl,
    isDirectoryListingHtml,
    isSandboxPreviewExpired,
    isSandboxPreviewGone,
    latestSandboxPreview,
    sandboxPreviewContentType,
    sandboxPreviewFileName,
    sandboxPreviewKind,
    sandboxPreviewMayBeDirectory,
    sandboxPreviewOpensInPane,
    sandboxPreviewPageName,
} from '#/lib/sandboxPreview.js';
import { downloadSandboxPreview } from '#/lib/sandboxPreviewDownload.js';
import {
    fetchSandboxPreviewIsDirectoryListing,
    fetchSandboxPreviewLiveness,
    resetSandboxPreviewLivenessCache,
} from '#/lib/sandboxPreviewLiveness.js';

describe('extractSandboxPreview url parsing', () => {
    it('reads a bare URL string output', () => {
        expect(extractSandboxPreview('sandbox_preview', 'https://sb-1uw01wtihd93.vercel.run')?.url).toBe(
            'https://sb-1uw01wtihd93.vercel.run',
        );
    });

    it('reads a url field off an object output', () => {
        expect(
            extractSandboxPreview('sandbox_preview', {
                url: 'https://sb-1uw01wtihd93.vercel.run/page',
                path: '/page',
            })?.url,
        ).toBe('https://sb-1uw01wtihd93.vercel.run/page');
    });

    it('trims whitespace around the URL', () => {
        expect(extractSandboxPreview('sandbox_preview', '  https://sb-1uw01wtihd93.vercel.run  ')?.url).toBe(
            'https://sb-1uw01wtihd93.vercel.run',
        );
    });

    it('ignores other tool names', () => {
        expect(extractSandboxPreview('bash', 'https://sb-1uw01wtihd93.vercel.run')).toBeNull();
    });

    it('ignores output with no usable url', () => {
        expect(extractSandboxPreview('sandbox_preview', undefined)).toBeNull();
        expect(extractSandboxPreview('sandbox_preview', { stdout: 'ok' })).toBeNull();
        expect(extractSandboxPreview('sandbox_preview', 'not a url')).toBeNull();
        expect(extractSandboxPreview('sandbox_preview', { url: 42 })).toBeNull();
    });

    it('rejects non-sandbox hosts so a card cannot open an arbitrary site', () => {
        expect(extractSandboxPreview('sandbox_preview', 'https://evil.example/phish.json')).toBeNull();
        expect(
            extractSandboxPreview('sandbox_preview', { url: 'https://evil.example/report.pdf', expired: false }),
        ).toBeNull();
        expect(extractSandboxPreview('sandbox_preview', 'http://sb-1.vercel.run/insecure')).toBeNull();
    });
});

describe('collectSandboxPreviews', () => {
    it('collects unique preview urls in thread order', () => {
        const messages = [
            {
                parts: [
                    { type: 'text', state: 'done' },
                    {
                        type: 'dynamic-tool',
                        toolCallId: 'p1',
                        toolName: 'sandbox_preview',
                        state: 'output-available',
                        input: {},
                        output: { url: 'https://sb-old.vercel.run' },
                    },
                ],
            },
            {
                parts: [
                    {
                        type: 'dynamic-tool',
                        toolCallId: 'p2',
                        toolName: 'sandbox_preview',
                        state: 'output-available',
                        input: {},
                        output: { url: 'https://sb-new.vercel.run' },
                    },
                    {
                        type: 'dynamic-tool',
                        toolCallId: 'p3',
                        toolName: 'sandbox_preview',
                        state: 'output-available',
                        input: {},
                        output: { url: 'https://sb-old.vercel.run' },
                    },
                ],
            },
        ];
        expect(collectSandboxPreviews(messages)).toEqual([
            { url: 'https://sb-old.vercel.run', expiresAt: null },
            { url: 'https://sb-new.vercel.run', expiresAt: null },
        ]);
    });
});

describe('sandboxPreviewPageName', () => {
    it('treats the site root and index.html as unnamed (Index in the UI)', () => {
        expect(sandboxPreviewPageName('https://sb-1.vercel.run')).toBeNull();
        expect(sandboxPreviewPageName('https://sb-1.vercel.run/')).toBeNull();
        expect(sandboxPreviewPageName('https://sb-1.vercel.run/index.html')).toBeNull();
    });

    it('uses the last path segment otherwise', () => {
        expect(sandboxPreviewPageName('https://sb-1.vercel.run/about')).toBe('about');
        expect(sandboxPreviewPageName('https://sb-1.vercel.run/docs/guide.html')).toBe('guide.html');
    });
});

describe('sandboxPreviewKind', () => {
    it('classifies pdf and markdown by pathname', () => {
        expect(sandboxPreviewKind('https://sb-1.vercel.run/doc.pdf')).toBe('pdf');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/README.md')).toBe('markdown');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/notes.markdown')).toBe('markdown');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/')).toBe('html');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/about')).toBe('html');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/page.html')).toBe('html');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/page.htm')).toBe('html');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/data.json')).toBe('external');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/photo.png')).toBe('external');
    });

    it('only html, pdf, and markdown open in the side pane', () => {
        expect(sandboxPreviewOpensInPane('html')).toBe(true);
        expect(sandboxPreviewOpensInPane('pdf')).toBe(true);
        expect(sandboxPreviewOpensInPane('markdown')).toBe(true);
        expect(sandboxPreviewOpensInPane('external')).toBe(false);
    });
});

describe('sandboxPreviewContentType', () => {
    it('forces pdf and markdown types and otherwise keeps the response type', () => {
        expect(sandboxPreviewContentType('https://sb-1.vercel.run/doc.pdf', 'application/octet-stream')).toBe(
            'application/pdf',
        );
        expect(sandboxPreviewContentType('https://sb-1.vercel.run/README.md')).toBe('text/markdown; charset=utf-8');
        expect(sandboxPreviewContentType('https://sb-1.vercel.run/', 'text/html; charset=utf-8')).toBe(
            'text/html; charset=utf-8',
        );
    });
});

describe('sandboxPreviewFileName', () => {
    it('uses index.html for the site root unless a title is given', () => {
        expect(sandboxPreviewFileName('https://sb-1.vercel.run')).toBe('index.html');
        expect(sandboxPreviewFileName('https://sb-1.vercel.run', 'Index')).toBe('Index.html');
    });

    it('keeps an existing extension and adds .html otherwise', () => {
        expect(sandboxPreviewFileName('https://sb-1.vercel.run/about')).toBe('about.html');
        expect(sandboxPreviewFileName('https://sb-1.vercel.run/docs/guide.html')).toBe('guide.html');
    });
});

describe('collectFileWriteSignature', () => {
    it('joins settled write_file call ids in thread order', () => {
        expect(
            collectFileWriteSignature([
                {
                    parts: [
                        { type: 'dynamic-tool', toolCallId: 'w1', toolName: 'write_file', state: 'output-available' },
                        { type: 'dynamic-tool', toolCallId: 'w2', toolName: 'write_file', state: 'input-available' },
                        { type: 'dynamic-tool', toolCallId: 'b1', toolName: 'bash', state: 'output-available' },
                    ],
                },
                {
                    parts: [
                        { type: 'dynamic-tool', toolCallId: 'w3', toolName: 'write_file', state: 'output-available' },
                    ],
                },
            ]),
        ).toBe('w1\nw3');
    });
});

describe('extractSandboxPreview', () => {
    it('reads expiresAt in milliseconds', () => {
        expect(
            extractSandboxPreview('sandbox_preview', {
                url: 'https://sb-1uw01wtihd93.vercel.run',
                expiresAt: 1_800_000_000_000,
            }),
        ).toEqual({
            url: 'https://sb-1uw01wtihd93.vercel.run',
            expiresAt: 1_800_000_000_000,
        });
    });

    it('promotes unix-second expiresAt values to milliseconds', () => {
        expect(
            extractSandboxPreview('sandbox_preview', {
                url: 'https://sb-1uw01wtihd93.vercel.run',
                expiresAt: 1_800_000_000,
            })?.expiresAt,
        ).toBe(1_800_000_000_000);
    });

    it('treats expired:true as already expired', () => {
        const preview = extractSandboxPreview('sandbox_preview', {
            url: 'https://sb-1uw01wtihd93.vercel.run',
            expired: true,
        });
        expect(preview).toEqual({
            url: 'https://sb-1uw01wtihd93.vercel.run',
            expiresAt: 0,
        });
        expect(preview ? isSandboxPreviewExpired(preview) : false).toBe(true);
    });
});

describe('latestSandboxPreview', () => {
    it('returns the last sandbox preview in the part list', () => {
        expect(
            latestSandboxPreview([
                { type: 'text', state: 'done', text: 'hi' },
                {
                    type: 'dynamic-tool',
                    toolCallId: 'p1',
                    toolName: 'sandbox_preview',
                    state: 'output-available',
                    input: {},
                    output: { url: 'https://sb-old.vercel.run' },
                },
                {
                    type: 'dynamic-tool',
                    toolCallId: 'p2',
                    toolName: 'sandbox_preview',
                    state: 'output-available',
                    input: {},
                    output: { url: 'https://sb-new.vercel.run' },
                },
            ]),
        ).toEqual({ url: 'https://sb-new.vercel.run', expiresAt: null });
    });

    it('ignores sandbox output that has no preview URL', () => {
        expect(
            latestSandboxPreview([
                {
                    type: 'dynamic-tool',
                    toolCallId: 'p1',
                    toolName: 'sandbox_preview',
                    state: 'output-available',
                    input: {},
                    output: { ok: true, available: true, ports: [3000] },
                },
            ]),
        ).toBeNull();
    });
});

describe('isAllowedSandboxPreviewUrl', () => {
    it('allows https vercel.run preview hosts', () => {
        expect(isAllowedSandboxPreviewUrl('https://sb-1uw01wtihd93.vercel.run/page')).toBe(true);
    });

    it('rejects other hosts', () => {
        expect(isAllowedSandboxPreviewUrl('https://example.com')).toBe(false);
        expect(isAllowedSandboxPreviewUrl('http://sb-1uw01wtihd93.vercel.run')).toBe(false);
    });
});

describe('isSandboxPreviewGone', () => {
    it('treats 410, 404, and Vercel sandbox error headers as gone', () => {
        expect(isSandboxPreviewGone(410)).toBe(true);
        expect(isSandboxPreviewGone(404)).toBe(true);
        expect(isSandboxPreviewGone(200, 'SANDBOX_STOPPED')).toBe(true);
        expect(isSandboxPreviewGone(200)).toBe(false);
    });
});

describe('fetchSandboxPreviewLiveness', () => {
    afterEach(() => {
        resetSandboxPreviewLivenessCache();
        vi.unstubAllGlobals();
    });

    it('caches an expired probe and skips a second fetch', async () => {
        const fetchMock = vi.fn(async () => ({
            ok: true,
            json: async () => ({ expired: true }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        const url = 'https://sb-1uw01wtihd93.vercel.run';
        expect(await fetchSandboxPreviewLiveness(url)).toBe('expired');
        expect(await fetchSandboxPreviewLiveness(url)).toBe('expired');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('does not cache a live or failed probe', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce({ ok: true, json: async () => ({ expired: false }) })
            .mockResolvedValueOnce({ ok: false, json: async () => ({}) })
            .mockResolvedValueOnce({ ok: true, json: async () => ({ expired: true }) });
        vi.stubGlobal('fetch', fetchMock);

        const url = 'https://sb-live.vercel.run';
        expect(await fetchSandboxPreviewLiveness(url)).toBe('live');
        expect(await fetchSandboxPreviewLiveness(url)).toBe('live');
        expect(await fetchSandboxPreviewLiveness(url)).toBe('expired');
        expect(fetchMock).toHaveBeenCalledTimes(3);
    });
});

describe('sandboxPreviewMayBeDirectory', () => {
    it('treats the root and extensionless paths as folders', () => {
        expect(sandboxPreviewMayBeDirectory('https://sb-1.vercel.run')).toBe(true);
        expect(sandboxPreviewMayBeDirectory('https://sb-1.vercel.run/')).toBe(true);
        expect(sandboxPreviewMayBeDirectory('https://sb-1.vercel.run/reports/')).toBe(true);
    });

    it('treats paths with a file extension as files', () => {
        expect(sandboxPreviewMayBeDirectory('https://sb-1.vercel.run/index.html')).toBe(false);
        expect(sandboxPreviewMayBeDirectory('https://sb-1.vercel.run/report.pdf')).toBe(false);
    });
});

describe('isDirectoryListingHtml', () => {
    it('recognizes generated file lists', () => {
        expect(isDirectoryListingHtml('<html><head><title>Directory listing for /</title></head>')).toBe(true);
        expect(isDirectoryListingHtml('<title>Index of /</title>')).toBe(true);
        expect(isDirectoryListingHtml('<title>Files within /</title>')).toBe(true);
    });

    it('does not match an ordinary page', () => {
        expect(isDirectoryListingHtml('<title>Hyperliquid whales</title><h1>Index of tokens</h1>')).toBe(false);
    });
});

describe('fetchSandboxPreviewIsDirectoryListing', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('reads the listing flag from the API', async () => {
        const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ listing: true }) }));
        vi.stubGlobal('fetch', fetchMock);

        expect(await fetchSandboxPreviewIsDirectoryListing('https://sb-1.vercel.run')).toBe(true);
        expect(fetchMock).toHaveBeenCalledWith(
            `/chat-iframe/api/sandbox-preview?${new URLSearchParams({ url: 'https://sb-1.vercel.run', listing: '1' })}`,
        );
    });

    it('counts failures and foreign hosts as a page', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce({ ok: false, json: async () => ({ listing: true }) })
            .mockRejectedValueOnce(new Error('offline'));
        vi.stubGlobal('fetch', fetchMock);

        expect(await fetchSandboxPreviewIsDirectoryListing('https://sb-1.vercel.run')).toBe(false);
        expect(await fetchSandboxPreviewIsDirectoryListing('https://sb-1.vercel.run')).toBe(false);
        expect(await fetchSandboxPreviewIsDirectoryListing('https://example.com')).toBe(false);
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});

describe('downloadSandboxPreview', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    function setupDownload({ ok = true, status = 200, statusText = 'OK' } = {}) {
        const blob = new Blob(['<html></html>'], { type: 'text/html' });
        const fetchMock = vi.fn(async () => ({ ok, status, statusText, blob: async () => blob }));
        vi.stubGlobal('fetch', fetchMock);

        const revoked: string[] = [];
        URL.createObjectURL = vi.fn(() => 'blob:preview') as typeof URL.createObjectURL;
        URL.revokeObjectURL = vi.fn((value: string) => {
            revoked.push(value);
        }) as typeof URL.revokeObjectURL;

        const link = { href: '', download: '', style: { display: '' }, click: vi.fn() };
        const body = { appendChild: vi.fn(), removeChild: vi.fn() };
        vi.stubGlobal('document', {
            createElement: vi.fn(() => link),
            body,
        });

        return { fetchMock, link, body, revoked };
    }

    it('fetches the proxy and saves the page under the display title', async () => {
        const { fetchMock, link, body, revoked } = setupDownload();
        const url = 'https://sb-1uw01wtihd93.vercel.run';

        expect(await downloadSandboxPreview(url, 'Index')).toBe('ok');
        expect(fetchMock).toHaveBeenCalledWith(
            `/chat-iframe/api/sandbox-preview?url=${encodeURIComponent(url)}&download=1`,
        );
        expect(link.download).toBe('Index.html');
        expect(link.click).toHaveBeenCalledOnce();
        expect(body.appendChild).toHaveBeenCalledWith(link);
        expect(body.removeChild).toHaveBeenCalledWith(link);
        expect(revoked).toContain('blob:preview');
    });

    it('returns expired when the proxy responds 410', async () => {
        setupDownload({ ok: false, status: 410, statusText: 'Gone' });
        expect(await downloadSandboxPreview('https://sb-1uw01wtihd93.vercel.run', 'Index')).toBe('expired');
    });
});

describe('findSandboxPreviewMessageId', () => {
    const part = (url: string) => ({
        type: 'dynamic-tool',
        state: 'output-available',
        toolName: 'sandbox_preview',
        output: { url },
    });

    it('finds the first message that produced the preview', () => {
        const messages = [
            { id: 'a', parts: [{ type: 'text' }] },
            { id: 'b', parts: [part('https://sb-1.vercel.run/report.html')] },
            { id: 'c', parts: [part('https://sb-1.vercel.run/report.html')] },
        ];
        expect(findSandboxPreviewMessageId(messages, 'https://sb-1.vercel.run/report.html')).toBe('b');
    });

    it('returns null when no message has it', () => {
        expect(findSandboxPreviewMessageId([{ id: 'a', parts: [] }], 'https://sb-1.vercel.run/x')).toBeNull();
    });
});
