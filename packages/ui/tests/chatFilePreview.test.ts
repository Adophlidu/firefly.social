import { describe, expect, it } from 'vitest';

import { chatFilePreviewKind, isAllowedChatFileUrl, isChatFilePreviewKind } from '#/chatFilePreview.js';

describe('chatFilePreviewKind', () => {
    it('classifies by media type first', () => {
        expect(chatFilePreviewKind('image/png', 'shot.png')).toBe('image');
        expect(chatFilePreviewKind('application/pdf', 'report')).toBe('pdf');
        expect(chatFilePreviewKind('text/markdown', 'notes')).toBe('markdown');
        expect(chatFilePreviewKind('text/csv', 'data')).toBe('text');
        expect(chatFilePreviewKind('application/json; charset=utf-8', 'data')).toBe('text');
    });

    it('falls back to the extension for generic or misleading media types', () => {
        expect(chatFilePreviewKind('application/octet-stream', 'report.PDF')).toBe('pdf');
        expect(chatFilePreviewKind('', 'README.md')).toBe('markdown');
        expect(chatFilePreviewKind('video/mp2t', 'index.ts')).toBe('text');
    });

    it('shows HTML as source text, never as a page', () => {
        expect(chatFilePreviewKind('text/html', 'page.html')).toBe('text');
    });

    it('has no preview for binary office and archive files', () => {
        expect(
            chatFilePreviewKind('application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'a.docx'),
        ).toBeNull();
        expect(chatFilePreviewKind('application/zip', 'a.zip')).toBeNull();
        expect(chatFilePreviewKind('application/octet-stream', 'noext')).toBeNull();
    });
});

describe('isChatFilePreviewKind', () => {
    it('accepts only the known kinds', () => {
        expect(isChatFilePreviewKind('pdf')).toBe(true);
        expect(isChatFilePreviewKind('html')).toBe(true);
        expect(isChatFilePreviewKind('external')).toBe(false);
        expect(isChatFilePreviewKind(undefined)).toBe(false);
    });

    it('never classifies an attachment as html; only library artifacts send that kind', () => {
        expect(chatFilePreviewKind('text/html', 'page.html')).toBe('text');
    });
});

describe('isAllowedChatFileUrl', () => {
    const origin = 'https://firefly.social';

    it('accepts blob URLs minted on the given origin', () => {
        expect(isAllowedChatFileUrl('blob:https://firefly.social/6f1c2b4e-1a2b', origin)).toBe(true);
    });

    it('rejects other origins, lookalike hosts and non-blob URLs', () => {
        expect(isAllowedChatFileUrl('blob:https://evil.example/6f1c', origin)).toBe(false);
        expect(isAllowedChatFileUrl('blob:https://firefly.social.evil.example/6f1c', origin)).toBe(false);
        expect(isAllowedChatFileUrl('blob:https://firefly.social:8443/6f1c', origin)).toBe(false);
        expect(isAllowedChatFileUrl('https://firefly.social/image.png', origin)).toBe(false);
        expect(isAllowedChatFileUrl('data:text/html,<script>alert(1)</script>', origin)).toBe(false);
        expect(isAllowedChatFileUrl('javascript:alert(1)', origin)).toBe(false);
    });

    it('rejects everything on an opaque origin', () => {
        expect(isAllowedChatFileUrl('blob:null/6f1c', 'null')).toBe(false);
        expect(isAllowedChatFileUrl('blob:/6f1c', '')).toBe(false);
    });
});
