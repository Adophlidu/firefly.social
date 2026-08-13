import { afterEach, describe, expect, it, vi } from 'vitest';

import { downloadImage } from '../downloadImage';

interface SetupOptions {
    ok?: boolean;
    statusText?: string;
}

function setup({ ok = true, statusText = 'OK' }: SetupOptions = {}) {
    const blob = new Blob(['image bytes'], { type: 'image/png' });
    const fetchMock = vi.fn(async () => ({ ok, statusText, blob: async () => blob }));
    vi.stubGlobal('fetch', fetchMock);

    const revoked: string[] = [];
    vi.stubGlobal('URL', {
        createObjectURL: vi.fn(() => 'blob:image'),
        revokeObjectURL: vi.fn((u: string) => revoked.push(u)),
    });

    const link = { href: '', download: '', style: { display: '' }, click: vi.fn() };
    const body = { appendChild: vi.fn(), removeChild: vi.fn() };
    vi.stubGlobal('document', {
        createElement: vi.fn(() => link),
        body,
    });

    return { fetchMock, link, body, revoked, blob };
}

afterEach(() => vi.unstubAllGlobals());

describe('downloadImage', () => {
    it('fetches the url, triggers a click on a temporary anchor, and revokes the object url', async () => {
        const { fetchMock, link, body, revoked } = setup();
        await downloadImage('https://example.com/a.png', 'a.png');

        expect(fetchMock).toHaveBeenCalledWith('https://example.com/a.png');
        expect(link.href).toBe('blob:image');
        expect(link.download).toBe('a.png');
        expect(link.click).toHaveBeenCalledOnce();
        expect(body.appendChild).toHaveBeenCalledWith(link);
        expect(body.removeChild).toHaveBeenCalledWith(link);
        expect(revoked).toContain('blob:image');
    });

    it('throws when the response is not ok', async () => {
        setup({ ok: false, statusText: 'Not Found' });
        await expect(downloadImage('https://example.com/missing.png', 'a.png')).rejects.toThrow(/Not Found/);
    });
});
