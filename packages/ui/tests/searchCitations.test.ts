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

    it('reads nested web.results and markdown payloads', () => {
        expect(
            parseSearchSources({
                web: { results: [{ formattedUrl: 'https://aqi.example/wenzhou', title: 'Wenzhou air quality' }] },
            }),
        ).toEqual([AQI]);
        expect(parseSearchSources('See [AQI](https://aqi.example/wenzhou) and https://uv.example/forecast')).toEqual([
            { url: 'https://aqi.example/wenzhou', title: 'aqi.example' },
            { url: 'https://uv.example/forecast', title: 'uv.example' },
        ]);
    });

    it('unwraps MCP text content that embeds JSON results', () => {
        expect(
            parseSearchSources({
                content: [{ type: 'text', text: JSON.stringify({ results: [AQI] }) }],
            }),
        ).toEqual([AQI]);
    });

    it('reads OpenAI sources[] and Anthropic web_search_result arrays', () => {
        expect(
            parseSearchSources({
                action: { type: 'search', query: 'wenzhou aqi' },
                sources: [
                    { type: 'url', url: 'https://aqi.example/wenzhou' },
                    { type: 'api', name: 'weather' },
                    { type: 'url', url: 'https://uv.example/forecast' },
                ],
            }),
        ).toEqual([
            { url: 'https://aqi.example/wenzhou', title: 'aqi.example' },
            { url: 'https://uv.example/forecast', title: 'uv.example' },
        ]);
        expect(
            parseSearchSources([
                {
                    type: 'web_search_result',
                    url: 'https://aqi.example/wenzhou',
                    title: 'Wenzhou air quality',
                    pageAge: null,
                    encryptedContent: 'x',
                },
            ]),
        ).toEqual([AQI]);
        expect(parseSearchSources({ type: 'json', value: { sources: [{ type: 'url', url: AQI.url }] } })).toEqual([
            { url: AQI.url, title: 'aqi.example' },
        ]);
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

    it('uses web_fetch urls when there was no search turn', () => {
        const parts: ChatMessagePart[] = [
            {
                type: 'dynamic-tool',
                toolCallId: 'f0',
                toolName: 'web_fetch',
                state: 'output-available',
                input: { url: AQI.url },
                output: { url: AQI.url, title: AQI.title },
            },
        ];
        expect(citationTurnsFromParts(parts)).toEqual([[AQI]]);
    });

    it('reads eve.logical names and source-shaped output when the tool name is not web_search', () => {
        expect(
            citationTurnsFromParts([
                {
                    type: 'dynamic-tool',
                    toolCallId: 's0',
                    toolName: 'provider_managed_search',
                    state: 'output-available',
                    input: { query: 'aqi' },
                    output: { results: [AQI] },
                    toolMetadata: { eve: { kind: 'tool-call', name: 'web_search' } },
                },
            ]),
        ).toEqual([[AQI]]);
        expect(
            citationTurnsFromParts([
                {
                    type: 'dynamic-tool',
                    toolCallId: 's1',
                    toolName: 'provider-search',
                    state: 'output-available',
                    input: {},
                    output: { sources: [{ url: UV.url, title: UV.title }] },
                },
            ]),
        ).toEqual([[UV]]);
    });
});

describe('rewriteSearchCitations', () => {
    it('turns a clustered cite into one hostname capsule with +N and lists unique sources', () => {
        const source = `空气质量为优。${cite('turn0search0', 'turn0search1')}`;
        expect(rewriteSearchCitations(source, [[AQI, UV]])).toEqual({
            text: '空气质量为优。[aqi.example|+1](https://aqi.example/wenzhou "cite:Wenzhou air quality")',
            citations: [AQI, UV],
        });
    });

    it('repeats the same capsule when the same url is cited twice', () => {
        const source = `${cite('turn0search0')} then ${cite('turn0search0')}`;
        const result = rewriteSearchCitations(source, [[AQI]]);
        expect(result.text).toBe(
            '[aqi.example](https://aqi.example/wenzhou "cite:Wenzhou air quality") then [aqi.example](https://aqi.example/wenzhou "cite:Wenzhou air quality")',
        );
        expect(result.citations).toEqual([AQI]);
    });

    it('treats turnN as 1-based when that index is just past the last search', () => {
        const source = cite('turn1search0');
        expect(rewriteSearchCitations(source, [[AQI]]).text).toBe(
            '[aqi.example](https://aqi.example/wenzhou "cite:Wenzhou air quality")',
        );
    });

    it('keeps 0-based turn1 when a second search exists', () => {
        const source = cite('turn1search0');
        expect(rewriteSearchCitations(source, [[AQI], [UV]]).text).toBe(
            '[uv.example](https://uv.example/forecast "cite:UV forecast")',
        );
    });

    it('falls back to a flat result index when the turn is missing', () => {
        expect(rewriteSearchCitations(cite('turn9search1'), [[AQI, UV]]).text).toBe(
            '[uv.example](https://uv.example/forecast "cite:UV forecast")',
        );
    });

    it('resolves live OpenAI web_search sources into capsules instead of empty GFM footnotes', () => {
        const text = `属于中等强度。${cite('turn1search0', 'turn1search1')}`;
        const parts: ChatMessagePart[] = [
            {
                type: 'dynamic-tool',
                toolCallId: 's0',
                toolName: 'web_search',
                state: 'output-available',
                input: { query: 'wenzhou aqi uv' },
                output: {
                    action: { type: 'search', query: 'wenzhou aqi uv' },
                    sources: [
                        { type: 'url', url: AQI.url },
                        { type: 'url', url: UV.url },
                    ],
                },
            },
            { type: 'text', text },
        ];
        const result = rewriteSearchCitations(text, citationTurnsFromParts(parts));
        expect(result.text).toBe(`属于中等强度。[aqi.example|+1](${AQI.url} "cite:aqi.example")`);
        expect(result.text).not.toContain('[^1]: Source 1');
        expect(result.citations).toEqual([
            { url: AQI.url, title: 'aqi.example' },
            { url: UV.url, title: 'uv.example' },
        ]);
    });

    it('strips unresolved tokens instead of drawing empty marks', () => {
        const token = cite('turn0search0');
        const source = `Prose ${token}\n\n\`\`\`\n${token}\n\`\`\`\n`;
        const result = rewriteSearchCitations(source, []);
        expect(result.text).toBe(`Prose \n\n\`\`\`\n${token}\n\`\`\`\n`);
        expect(result.citations).toEqual([]);
    });

    it('capsules only the refs that resolve when a cluster is mixed', () => {
        expect(rewriteSearchCitations(`优。${cite('turn0search9', 'turn0search0')}`, [[AQI]])).toEqual({
            text: '优。[aqi.example](https://aqi.example/wenzhou "cite:Wenzhou air quality")',
            citations: [AQI],
        });
    });

    it('hides a trailing incomplete token so streaming does not flash glyphs', () => {
        expect(rewriteSearchCitations(`优。${OPEN}cite${SEP}turn0search0`, [[AQI]]).text).toBe('优。');
    });
});
