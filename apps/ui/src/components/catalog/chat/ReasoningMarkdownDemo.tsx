'use client';

import { ReasoningMarkdown } from '@dimensiondev/ui/ReasoningMarkdown';
import { memo, useEffect, useState } from 'react';

const SHORT_SAMPLE = `**Recognizing a mistake**

I seem to have accidentally created an empty file that wasn't needed, which might also violate some guidelines.

**Creating a weather page**

I need to create a webpage, possibly using 2026 as the date suggested by the developer and the weather info.

1. Read existing files before writing
2. Keep the page static
3. Fold the weather data into the layout
`;

const LONG_SAMPLE = `**Recognizing a mistake**

I seem to have accidentally created an empty file that wasn't needed, which might also violate some guidelines. It makes me wonder if I should have been more careful since it says to create new files only when explicitly requested.

**Creating a weather page**

I need to create a webpage, possibly using 2026 as the date suggested by the developer and the weather info. First, I have to ensure I read existing files before writing anything.

- Confirm the destination path
- Keep CSS and JavaScript inline
- Fold the weather data into the layout

The weather data will be incorporated, and I know I don't need citations for the page itself, just for the data used.

**Checking layout constraints**

The page should stay readable on a narrow column. Headings, lists, and paragraphs all share one size and color so the thinking stays quiet next to the reply.

\`const path = '/workspace/shanghai-weather/index.html'\`

A long reasoning stream like this overflows the max height and the newest line stays in view while it is still growing.
`;

export const ReasoningMarkdownBlocksDemo = memo(function ReasoningMarkdownBlocksDemo() {
    return (
        <div className="w-full max-w-lg">
            <ReasoningMarkdown>{SHORT_SAMPLE}</ReasoningMarkdown>
        </div>
    );
});

export const ReasoningMarkdownOverflowDemo = memo(function ReasoningMarkdownOverflowDemo() {
    return (
        <div className="w-full max-w-lg">
            <ReasoningMarkdown>{LONG_SAMPLE}</ReasoningMarkdown>
        </div>
    );
});

export const ReasoningMarkdownFollowDemo = memo(function ReasoningMarkdownFollowDemo() {
    const [text, setText] = useState('');

    useEffect(() => {
        let index = 0;
        const timer = window.setInterval(() => {
            index = Math.min(index + 16, LONG_SAMPLE.length);
            setText(LONG_SAMPLE.slice(0, index));
            if (index >= LONG_SAMPLE.length) window.clearInterval(timer);
        }, 40);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <div className="w-full max-w-lg">
            <ReasoningMarkdown follow>{text}</ReasoningMarkdown>
        </div>
    );
});
