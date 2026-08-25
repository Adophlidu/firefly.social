'use client';

import { Markdown } from '@dimensiondev/ui/Markdown';
import { memo, useEffect, useState } from 'react';

import { MARKDOWN_SAMPLES } from '#/components/catalog/markdownSamples.js';

export const MarkdownDemo = memo(function MarkdownDemo({
    source,
    streaming = false,
}: {
    source: string;
    streaming?: boolean;
}) {
    return (
        <div className="w-full min-w-0">
            <Markdown streaming={streaming}>{source}</Markdown>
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
