import { AttachmentType, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { openPreviewMediaModal } = vi.hoisted(() => ({ openPreviewMediaModal: vi.fn() }));

vi.mock('#/controllers/openPreviewMediaModal.js', () => ({ openPreviewMediaModal }));

import { openChatImagePreview } from '#/controllers/openChatImagePreview.js';

const images = [
    { url: 'https://example.com/a.jpg', alt: 'A' },
    { url: 'https://example.com/b.jpg', alt: 'B' },
];

beforeEach(() => openPreviewMediaModal.mockClear());

describe('openChatImagePreview', () => {
    test('opens the post media viewer at the clicked image', () => {
        expect(openChatImagePreview(images, 1)).toBe(true);
        expect(openPreviewMediaModal).toHaveBeenCalledWith({
            index: 1,
            source: Source.Firefly,
            medias: [
                { type: AttachmentType.Image, uri: 'https://example.com/a.jpg', alt: 'A' },
                { type: AttachmentType.Image, uri: 'https://example.com/b.jpg', alt: 'B' },
            ],
        });
    });

    test.each([-1, 2, 0.5, '1', undefined])('starts at the first image for index %s', (index) => {
        openChatImagePreview(images, index);
        expect(openPreviewMediaModal.mock.calls[0][0].index).toBe(0);
    });

    test('drops non-https images and refuses an empty gallery', () => {
        expect(openChatImagePreview([{ url: 'javascript:alert(1)', alt: 'x' }], 0)).toBe(false);
        expect(openChatImagePreview('nope', 0)).toBe(false);
        expect(openPreviewMediaModal).not.toHaveBeenCalled();
    });
});
