import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    collectFileWriteSignature,
    collectSandboxPreviews,
    extractSandboxPreview,
    extractSandboxPreviewUrl,
    isAllowedSandboxPreviewUrl,
    isSandboxPreviewExpired,
    isSandboxPreviewGone,
    latestSandboxPreview,
    sandboxPreviewPageName,
} from '#/lib/sandboxPreview.js';
import { fetchSandboxPreviewLiveness, resetSandboxPreviewLivenessCache } from '#/lib/sandboxPreviewLiveness.js';

describe('extractSandboxPreviewUrl', () => {
    it('reads a bare URL string output', () => {
        expect(extractSandboxPreviewUrl('sandbox_preview', 'https://sb-1uw01wtihd93.vercel.run')).toBe(
            'https://sb-1uw01wtihd93.vercel.run',
        );
    });

    it('reads a url field off an object output', () => {
        expect(
            extractSandboxPreviewUrl('sandbox_preview', {
                url: 'https://sb-1uw01wtihd93.vercel.run/page',
                path: '/page',
            }),
        ).toBe('https://sb-1uw01wtihd93.vercel.run/page');
    });

    it('trims whitespace around the URL', () => {
        expect(extractSandboxPreviewUrl('sandbox_preview', '  https://sb-1uw01wtihd93.vercel.run  ')).toBe(
            'https://sb-1uw01wtihd93.vercel.run',
        );
    });

    it('ignores other tool names', () => {
        expect(extractSandboxPreviewUrl('bash', 'https://sb-1uw01wtihd93.vercel.run')).toBeNull();
    });

    it('ignores output with no usable url', () => {
        expect(extractSandboxPreviewUrl('sandbox_preview', undefined)).toBeNull();
        expect(extractSandboxPreviewUrl('sandbox_preview', { stdout: 'ok' })).toBeNull();
        expect(extractSandboxPreviewUrl('sandbox_preview', 'not a url')).toBeNull();
        expect(extractSandboxPreviewUrl('sandbox_preview', { url: 42 })).toBeNull();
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
