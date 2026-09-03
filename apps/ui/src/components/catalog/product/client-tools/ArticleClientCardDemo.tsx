'use client';

import { type ArticleCardData, ArticleClientCard } from '@dimensiondev/ui/ArticleClientCard';
import { memo } from 'react';

const WITH_COVER: ArticleCardData = {
    title: 'The Endgame for Ethereum Scaling',
    excerpt:
        'Rollups inherit security from L1 while moving execution off-chain. This piece walks through the data-availability tradeoffs and why blobs changed the economics.',
    cover: 'https://images.mirror-media.xyz/publication-images/endgame.png',
    author: 'vitalik.eth',
    authorAvatar: 'https://cdn.stamp.fyi/avatar/vitalik.eth',
    platform: 'Mirror',
    timestamp: Date.parse('2026-01-05T00:00:00Z'),
    href: 'https://firefly.social/article/endgame-eth-scaling',
};

const NO_COVER: ArticleCardData = {
    title: 'Notes on prediction-market design',
    excerpt: 'A short field guide to LMSR vs. order books, resolution risk, and why liquidity mining rarely helps.',
    author: 'writer.eth',
    platform: 'Paragraph',
    timestamp: Date.parse('2025-11-20T00:00:00Z'),
    href: 'https://firefly.social/article/prediction-market-design',
};

export const ArticleCardWithCoverDemo = memo(function ArticleCardWithCoverDemo() {
    return (
        <div className="w-full max-w-lg">
            <ArticleClientCard target={{ id: 'endgame-eth-scaling' }} data={WITH_COVER} />
        </div>
    );
});

export const ArticleCardNoCoverDemo = memo(function ArticleCardNoCoverDemo() {
    return (
        <div className="w-full max-w-lg">
            <ArticleClientCard target={{ id: 'prediction-market-design' }} data={NO_COVER} />
        </div>
    );
});

export const ArticleCardPendingDemo = memo(function ArticleCardPendingDemo() {
    return (
        <div className="w-full max-w-lg">
            <ArticleClientCard target={{ id: 'x' }} data={WITH_COVER} pending />
        </div>
    );
});

export const ArticleCardErrorDemo = memo(function ArticleCardErrorDemo() {
    // An unknown id: the article request resolves empty and the card shows its error state.
    return (
        <div className="w-full max-w-lg">
            <ArticleClientCard target={{ id: 'unsupported-demo-article' }} />
        </div>
    );
});
