'use client';

import { Markdown, type SearchCitationSource } from '@dimensiondev/ui/Markdown';
import { memo, useEffect, useState } from 'react';

import { MARKDOWN_SAMPLES } from '#/components/catalog/foundation/markdown/markdownSamples.js';

export const SEARCH_CITATION_TURNS: ReadonlyArray<readonly SearchCitationSource[]> = [
    [
        {
            url: 'https://airnow.gov/aqi',
            title: 'Air quality index',
        },
        {
            url: 'https://www.epa.gov/sunsafety/uv-index-scale-0',
            title: 'UV index scale',
        },
    ],
];

export const MarkdownDemo = memo(function MarkdownDemo({
    source,
    streaming = false,
    citationTurns,
}: {
    source: string;
    streaming?: boolean;
    citationTurns?: ReadonlyArray<readonly SearchCitationSource[]>;
}) {
    return (
        <div className="w-full min-w-0">
            <Markdown streaming={streaming} citationTurns={citationTurns}>
                {source}
            </Markdown>
        </div>
    );
});

export const MarkdownStreamingDemo = memo(function MarkdownStreamingDemo() {
    const [text, setText] = useState('');

    useEffect(() => {
        let index = 0;
        const sample = MARKDOWN_SAMPLES.streaming;
        const timer = window.setInterval(() => {
            index = Math.min(index + 12, sample.length);
            setText(sample.slice(0, index));
            if (index >= sample.length) window.clearInterval(timer);
        }, 40);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <div className="w-full min-w-0">
            <Markdown streaming>{text}</Markdown>
        </div>
    );
});
