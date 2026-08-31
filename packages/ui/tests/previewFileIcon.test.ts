import { describe, expect, it } from 'vitest';

import { previewFileExtension, previewFileIcon } from '#/previewFileIcon.js';

describe('previewFileExtension', () => {
    it('reads the last extension, ignoring names without one', () => {
        expect(previewFileExtension('photo.png')).toBe('png');
        expect(previewFileExtension('archive.tar.gz')).toBe('gz');
        expect(previewFileExtension('Index')).toBeNull();
        expect(previewFileExtension('README.md')).toBe('md');
    });
});

describe('previewFileIcon', () => {
    it('maps common formats onto distinct icon families', () => {
        expect(previewFileIcon('Index')).toBe('html');
        expect(previewFileIcon('page.html')).toBe('html');
        expect(previewFileIcon('report.pdf')).toBe('pdf');
        expect(previewFileIcon('README.md')).toBe('markdown');
        expect(previewFileIcon('notes.txt')).toBe('markdown');
        expect(previewFileIcon('photo.png')).toBe('image');
        expect(previewFileIcon('clip.mp4')).toBe('video');
        expect(previewFileIcon('track.mp3')).toBe('audio');
        expect(previewFileIcon('data.json')).toBe('code');
        expect(previewFileIcon('app.ts')).toBe('code');
        expect(previewFileIcon('rows.csv')).toBe('table');
        expect(previewFileIcon('bundle.zip')).toBe('archive');
        expect(previewFileIcon('blob.bin')).toBe('file');
    });
});
