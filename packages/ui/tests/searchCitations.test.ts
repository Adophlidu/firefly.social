import { describe, expect, it } from 'vitest';

import type { ChatMessagePart } from '#/chatToolTypes.js';
import {
    citationTurnsFromParts,
    parseSearchSources,
    rewriteSearchCitations,
    type SearchCitationSource,
} from '#/searchCitations.js';

const OPEN = '\uE200';
const SEP = '\uE202';
const CLOSE = '\uE201';

function cite(...refs: string[]): string {
    return `${OPEN}cite${refs.map((ref) => `${SEP}${ref}`).join('')}${CLOSE}`;
}

const AQI: SearchCitationSource = {
    url: 'https://aqi.example/wenzhou',
    title: 'Wenzhou air quality',
};
const UV: SearchCitationSource = {
    url: 'https://uv.example/forecast',
    title: 'UV forecast',
};

describe('parseSearchSources', () => {
    it('reads url/title/snippet from a results array', () => {
        expect(
            parseSearchSources({
                results: [
                    { url: 'https://aqi.example/wenzhou', title: 'Wenzhou air quality', snippet: 'AQI 优' },
                    { link: 'https://uv.example/forecast', name: 'UV forecast' },
                ],
            }),
        ).toEqual([{ url: 'https://aqi.example/wenzhou', title: 'Wenzhou air quality', description: 'AQI 优' }, UV]);
    });

    it('skips non-http items and unwraps a JSON string payload', () => {
        expect(
            parseSearchSources(
                JSON.stringify({
                    items: ['https://example.com', { href: 'ftp://x.example' }, { url: 'not-a-url' }],
                }),
            ),
        ).toEqual([{ url: 'https://example.com', title: 'example.com' }]);
    });
});

describe('citationTurnsFromParts', () => {
    it('keeps one slot per web_search call so turn indexes stay stable', () => {
        const parts: ChatMessagePart[] = [
            { type: 'text', text: 'hi' },
            {
                type: 'dynamic-tool',
                toolCallId: 's0',
                toolName: 'web_search',
                state: 'input-available',
                input: { query: 'aqi' },
            },
            {
                type: 'dynamic-tool',
                toolCallId: 's1',
                toolName: 'web_search',
                state: 'output-available',
                input: { query: 'uv' },
                output: { results: [UV] },
            },
        ];
        expect(citationTurnsFromParts(parts)).toEqual([[], [UV]]);
    });
});

describe('rewriteSearchCitations', () => {
    it('turns a clustered cite into numbered titled links and lists unique sources', () => {
        const source = `空气质量为优。${cite('turn0search0', 'turn0search1')}`;
        expect(rewriteSearchCitations(source, [[AQI, UV]])).toEqual({
            text: '空气质量为优。[1](https://aqi.example/wenzhou "Wenzhou air quality")[2](https://uv.example/forecast "UV forecast")',
            citations: [AQI, UV],
        });
    });

    it('reuses the number when the same url is cited twice', () => {
        const source = `${cite('turn0search0')} then ${cite('turn0search0')}`;
        const result = rewriteSearchCitations(source, [[AQI]]);
        expect(result.text).toBe(
            '[1](https://aqi.example/wenzhou "Wenzhou air quality") then [1](https://aqi.example/wenzhou "Wenzhou air quality")',
        );
        expect(result.citations).toEqual([AQI]);
    });

    it('treats turnN as 1-based when that index is just past the last search', () => {
        const source = cite('turn1search0');
        expect(rewriteSearchCitations(source, [[AQI]]).text).toBe(
            '[1](https://aqi.example/wenzhou "Wenzhou air quality")',
        );
    });

    it('keeps 0-based turn1 when a second search exists', () => {
        const source = cite('turn1search0');
        expect(rewriteSearchCitations(source, [[AQI], [UV]]).text).toBe(
            '[1](https://uv.example/forecast "UV forecast")',
        );
    });

    it('strips unresolved tokens and leaves fenced code alone', () => {
        const token = cite('turn0search0');
        const source = `Prose ${token}\n\n\`\`\`\n${token}\n\`\`\`\n`;
        expect(rewriteSearchCitations(source, []).text).toBe(`Prose \n\n\`\`\`\n${token}\n\`\`\`\n`);
    });

    it('hides a trailing incomplete token so streaming does not flash glyphs', () => {
        expect(rewriteSearchCitations(`优。${OPEN}cite${SEP}turn0search0`, [[AQI]]).text).toBe('优。');
    });
});
