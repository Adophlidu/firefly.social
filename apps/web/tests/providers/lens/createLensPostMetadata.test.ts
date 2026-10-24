import { MetadataAttributeType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import { PostMainFocus } from '#/providers/lens/metadata/post/Base.js';
import { createLensPostMetadata } from '#/providers/lens/postToLens.js';

describe('createLensPostMetadata', () => {
    test('omits attributes/tags when none provided (no min(1) validation failure)', () => {
        const meta = createLensPostMetadata({ title: 'Post by #foo', content: 'hello' });

        expect(meta.lens.attributes).toBeUndefined();
        expect(meta.lens.tags).toBeUndefined();
    });

    test('coerces an empty attributes array to undefined (FW-7852: [] failed .min(1))', () => {
        // An Orb comment without a position seeds lpt1Attributes to EMPTY_LIST ([]).
        // The Lens schema rejects attributes: [] (min 1), so it must be omitted.
        const meta = createLensPostMetadata({
            title: 'Post by #foo',
            content: 'hello',
            attributes: [],
            tags: [],
        });

        expect(meta.lens.attributes).toBeUndefined();
        expect(meta.lens.tags).toBeUndefined();
    });

    test('passes non-empty attributes through', () => {
        const attributes: MetadataAttribute[] = [
            { key: 'lpt1_price', type: MetadataAttributeType.NUMBER, value: '0.62' },
            { key: 'lpt1_outcome', type: MetadataAttributeType.STRING, value: 'Yes' },
        ];

        const meta = createLensPostMetadata({ title: 'Post by #foo', content: 'hello', attributes });

        expect(meta.lens.attributes).toEqual(attributes);
    });

    test('passes non-empty tags through (order preserved; duplicates are rejected by the schema)', () => {
        const meta = createLensPostMetadata({
            title: 'Post by #foo',
            content: 'hello',
            tags: ['lpt1', 'worldcup'],
        });

        expect(meta.lens.tags).toEqual(['lpt1', 'worldcup']);
    });

    test('rejects duplicate tags (the schema is strict — buildLpt1Tags dedupes for this reason)', () => {
        expect(() =>
            createLensPostMetadata({ title: 'Post by #foo', content: 'hello', tags: ['lpt1', 'lpt1'] }),
        ).toThrow();
    });

    describe('media attachments', () => {
        const base = { title: 'Post by #foo', content: 'hello' };
        const gif = 'https://media.firefly.land/lens/a.gif';
        const png = 'https://media.firefly.land/lens/b.png';
        const mp4 = 'https://media.firefly.land/lens/c.mp4';

        test('a single image is not repeated in attachments', () => {
            // createPayloadAttachments lists every image in `attachments` and the
            // first one again in `image`; the main item must not appear twice.
            const meta = createLensPostMetadata(base, {
                image: { item: gif, type: 'image/gif' },
                attachments: [{ item: gif, type: 'image/gif', cover: gif }],
            });

            if (meta.lens.mainContentFocus !== PostMainFocus.IMAGE) throw new Error('Expected image metadata.');
            expect(meta.lens.image).toEqual({ item: gif, type: 'image/gif' });
            expect(meta.lens.attachments).toBeUndefined();
        });

        test('multiple images keep the main image in `image` and the rest in attachments', () => {
            const meta = createLensPostMetadata(base, {
                image: { item: gif, type: 'image/gif' },
                attachments: [
                    { item: gif, type: 'image/gif', cover: gif },
                    { item: png, type: 'image/png', cover: gif },
                ],
            });

            if (meta.lens.mainContentFocus !== PostMainFocus.IMAGE) throw new Error('Expected image metadata.');
            expect(meta.lens.image).toEqual({ item: gif, type: 'image/gif' });
            expect(meta.lens.attachments).toEqual([{ item: png, type: 'image/png' }]);
        });

        test('a single video is not repeated in attachments', () => {
            const meta = createLensPostMetadata(base, {
                video: { item: mp4, type: 'video/mp4', cover: png },
                attachments: [{ item: mp4, type: 'video/mp4', cover: png }],
            });

            if (meta.lens.mainContentFocus !== PostMainFocus.VIDEO) throw new Error('Expected video metadata.');
            expect(meta.lens.video).toEqual({ item: mp4, type: 'video/mp4' });
            expect(meta.lens.attachments).toBeUndefined();
        });
    });
});
