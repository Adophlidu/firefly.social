import { describe, expect, it } from 'vitest';

import { omitLeadingArticleCoverImage } from '#/helpers/omitLeadingArticleCoverImage.js';

const COVER =
    'https://imagedelivery.net/kDRCweMmqLnTPNlbum-pYA/prod/embed/a88c21ca-7373-4e88-9002-d09609fbbe58.jpeg/public';

describe('omitLeadingArticleCoverImage', () => {
    it('removes a leading figure that repeats the hero image', () => {
        const html = `<figure class="image"><img src="${COVER}"><figcaption></figcaption></figure><p>年輕的工地監工</p>`;

        expect(omitLeadingArticleCoverImage(html, COVER)).toBe('<p>年輕的工地監工</p>');
    });

    it('skips Matters empty smart-break paragraphs before the repeated cover', () => {
        const html = `<p><br class="smart"></p><figure class="image"><img src="${COVER}"></figure><p>正文</p>`;

        expect(omitLeadingArticleCoverImage(html, COVER)).toBe('<p>正文</p>');
    });

    it('keeps a leading image that is not the hero', () => {
        const html = '<figure class="image"><img src="https://example.com/other.jpg"></figure><p>正文</p>';

        expect(omitLeadingArticleCoverImage(html, COVER)).toBe(html);
    });

    it('removes the first matching image even when it is not leading', () => {
        const html = `<p>撰文</p><figure class="image"><img src="${COVER}"></figure><p>正文</p>`;

        expect(omitLeadingArticleCoverImage(html, COVER)).toBe('<p>撰文</p><p>正文</p>');
    });

    it('does not remove a later reuse of the same image', () => {
        const html = `<figure class="image"><img src="${COVER}"></figure><p>正文</p><figure class="image"><img src="${COVER}"></figure>`;

        expect(omitLeadingArticleCoverImage(html, COVER)).toBe(
            `<p>正文</p><figure class="image"><img src="${COVER}"></figure>`,
        );
    });

    it('returns the original HTML when there is no cover', () => {
        const html = `<figure class="image"><img src="${COVER}"></figure>`;

        expect(omitLeadingArticleCoverImage(html, null)).toBe(html);
    });
});
