'use client';

import { ArticleMarkup } from '@dimensiondev/ui/ArticleMarkup';
import { memo } from 'react';

const ARTICLE_BODY = `**Why we rebuilt the indexer**

The old pipeline fanned every backfill through a single queue, so a slow source
stalled the rest. The rewrite gives each source its own lane and a shared
back-pressure budget.

## What changed

- Per-source lanes with independent retry
- A shared budget so no lane can starve the others
- Checkpoints every 5,000 rows instead of per-batch

Full write-up and benchmarks: https://example.com/blog/indexer-rewrite

Questions? ping vitalik.twitter or drop a note at hello@example.com.

> Unspent backfill budget rolls over to the next window.`;

const TWITTER_BODY = `**Thread → article**

X long-form posts come through the same renderer with \`disableImage\`, clamped to
a fixed height with a fade. Headings flatten, links stay tappable.`;

export const ArticleMarkupBodyDemo = memo(function ArticleMarkupBodyDemo() {
    return (
        <div className="markup w-full max-w-[560px] break-words text-medium">
            <ArticleMarkup>{ARTICLE_BODY}</ArticleMarkup>
        </div>
    );
});

export const ArticleMarkupClampedDemo = memo(function ArticleMarkupClampedDemo() {
    return (
        <div className="markup relative h-[100px] w-full max-w-[560px] overflow-hidden break-words text-sm leading-[18px] text-secondary">
            <ArticleMarkup disableImage>{TWITTER_BODY}</ArticleMarkup>
            <div className="pointer-events-none absolute bottom-0 left-0 h-[60px] w-full bg-gradient-to-b from-transparent to-primaryBottom" />
        </div>
    );
});
