import { describe, expect, it } from 'vitest';

import { parseKnowledgeCardPayload } from '#/knowledgeCardData.js';

describe('parseKnowledgeCardPayload', () => {
    it('keeps title, subtitle, image, facts and source', () => {
        expect(
            parseKnowledgeCardPayload({
                title: ' Nintendo ',
                subtitle: 'Video game company',
                image: { url: 'https://example.com/hq.jpg', alt: 'Headquarters' },
                facts: [{ label: 'Founded', value: '1889' }],
                source: 'https://example.com/wiki/Nintendo',
            }),
        ).toEqual({
            title: 'Nintendo',
            subtitle: 'Video game company',
            image: { url: 'https://example.com/hq.jpg', alt: 'Headquarters' },
            facts: [{ label: 'Founded', value: '1889' }],
            source: 'https://example.com/wiki/Nintendo',
        });
    });

    it('drops a non-https image and source, and incomplete facts', () => {
        const data = parseKnowledgeCardPayload({
            title: 'X',
            image: { url: 'http://example.com/a.jpg', alt: 'a' },
            source: 'javascript:alert(1)',
            facts: [{ label: 'Founded' }, { label: '', value: '2020' }, { label: 'HQ', value: 'Tokyo' }, 'junk'],
        });
        expect(data).toEqual({ title: 'X', facts: [{ label: 'HQ', value: 'Tokyo' }] });
    });

    it('caps the facts at eight', () => {
        const facts = Array.from({ length: 12 }, (_, index) => ({ label: `L${index}`, value: `V${index}` }));
        expect(parseKnowledgeCardPayload({ title: 'X', facts })?.facts).toHaveLength(8);
    });

    it('returns null without a title', () => {
        expect(parseKnowledgeCardPayload({ title: '  ' })).toBeNull();
        expect(parseKnowledgeCardPayload({})).toBeNull();
    });
});
