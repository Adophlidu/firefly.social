/// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

vi.mock('@lingui/react/macro', () => createLinguiMacroMock());
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('@dimensiondev/ui/Markdown', () => ({
    Markdown: ({ children }: { children: string }) => createElement('div', { 'data-testid': 'markdown' }, children),
}));

import { MediaViewerFile } from '#/components/MediaViewerFile.js';

const url = `blob:${window.location.origin}/6f1c2b4e`;
const createdBlobs: Blob[] = [];

// jsdom's Blob lacks text()/arrayBuffer(), so serve a minimal stand-in for the fetched blob.
function serve(body: string) {
    const bytes = new TextEncoder().encode(body);
    const blob = { text: async () => body, arrayBuffer: async () => bytes.buffer };
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => ({ blob: async () => blob })),
    );
}

beforeEach(() => {
    createdBlobs.length = 0;
    URL.createObjectURL = vi.fn((blob: Blob) => {
        createdBlobs.push(blob);
        return 'blob:pdf-copy';
    });
    URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('MediaViewerFile', () => {
    test('re-wraps a real PDF as application/pdf before framing it', async () => {
        serve('%PDF-1.7\n...');
        render(createElement(MediaViewerFile, { url, title: 'report.pdf', kind: 'pdf' }));

        const frame = await screen.findByTitle('report.pdf');
        expect(frame.getAttribute('src')).toBe('blob:pdf-copy');
        expect(createdBlobs[0]?.type).toBe('application/pdf');
    });

    test('refuses to frame a file that only claims to be a PDF', async () => {
        serve('<html><script>alert(1)</script></html>');
        const { container } = render(createElement(MediaViewerFile, { url, title: 'fake.pdf', kind: 'pdf' }));

        await waitFor(() => expect(screen.getByText('Failed to load preview')).toBeTruthy());
        expect(container.querySelector('iframe')).toBeNull();
        expect(URL.createObjectURL).not.toHaveBeenCalled();
    });

    test('shows HTML source as inert text', async () => {
        serve('<img src=x onerror=alert(1)>');
        const { container } = render(createElement(MediaViewerFile, { url, title: 'page.html', kind: 'text' }));

        await screen.findByText('<img src=x onerror=alert(1)>');
        expect(container.querySelector('img')).toBeNull();
        expect(container.querySelector('pre')).not.toBeNull();
    });

    test('hands markdown to the markdown renderer as a string', async () => {
        serve('# Notes');
        render(createElement(MediaViewerFile, { url, title: 'notes.md', kind: 'markdown' }));

        expect((await screen.findByTestId('markdown')).textContent).toBe('# Notes');
    });

    test('renders an image in an <img> without fetching it', () => {
        serve('');
        render(createElement(MediaViewerFile, { url, title: 'shot.png', kind: 'image' }));

        expect(screen.getByAltText('shot.png').getAttribute('src')).toBe(url);
        expect(fetch).not.toHaveBeenCalled();
    });
});
