'use client';

import { ArticleCard, type ArticleCardLinkProps } from '@dimensiondev/ui/ArticleCard';
import { ArticleCardTitle } from '@dimensiondev/ui/ArticleCardTitle';
import { ArticleExcerptPreview } from '@dimensiondev/ui/ArticleExcerptPreview';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { memo, useState } from 'react';

import { demoAvatarURL } from '#/helpers/demoAvatar.js';

const ARTICLE_CARD_SAMPLES = {
    title: 'Trailblazers Season 5 is live — here is everything that changed',
    author: 'vitalik.eth',
    timeLabel: '3h',
    excerpt: `激动人心的 Trailblazers 赛季即将开启。第五赛季**6 月 16 日 12:00:01 UTC** 开始，奖励池约 300 万 TAIKO。

- 保持活跃，不要错过惊喜
- 排行榜每天刷新`,
} as const;

/** A plain anchor standing in for the app's Next.js link shim (which is what consumes `prefetch`). */
function DemoLink({ prefetch = false, ...props }: ArticleCardLinkProps) {
    return <a {...props} data-prefetch={prefetch} />;
}

const CoverPlaceholder = memo(function CoverPlaceholder() {
    return (
        <div className="flex size-full items-center justify-center bg-gradient-to-br from-[#3b82f6] to-[#8b5cf6] text-xs font-semibold text-white">
            cover 510×260
        </div>
    );
});

const AuthorRow = memo(function AuthorRow() {
    return (
        <div className="relative z-10 flex min-w-0 items-center gap-2">
            <Avatar src={demoAvatarURL(ARTICLE_CARD_SAMPLES.author, 64)} size={15} alt="" className="shrink-0" />
            <span className="truncate text-xs leading-4 text-second">{ARTICLE_CARD_SAMPLES.author}</span>
            <span className="whitespace-nowrap text-xs leading-4 text-second">{ARTICLE_CARD_SAMPLES.timeLabel}</span>
        </div>
    );
});

export const ArticleCardWithCoverDemo = memo(function ArticleCardWithCoverDemo() {
    return (
        <div className="w-full max-w-[510px]">
            <ArticleCard
                cover={<CoverPlaceholder />}
                title={<ArticleCardTitle title={ARTICLE_CARD_SAMPLES.title} className="text-[18px]" />}
                author={<AuthorRow />}
                href="https://firefly.social"
                ariaLabel={ARTICLE_CARD_SAMPLES.title}
                LinkComponent={DemoLink}
            />
        </div>
    );
});

export const ArticleCardExcerptDemo = memo(function ArticleCardExcerptDemo() {
    return (
        <div className="w-full max-w-[510px]">
            <ArticleCard
                title={<ArticleCardTitle title={ARTICLE_CARD_SAMPLES.title} className="text-[18px]" />}
                excerpt={<ArticleExcerptPreview markdown={ARTICLE_CARD_SAMPLES.excerpt} />}
                author={<AuthorRow />}
                href="https://firefly.social"
                ariaLabel={ARTICLE_CARD_SAMPLES.title}
                LinkComponent={DemoLink}
            />
        </div>
    );
});

export const ArticleCardClickableDemo = memo(function ArticleCardClickableDemo() {
    const [clicks, setClicks] = useState(0);
    return (
        <div className="w-full max-w-[510px]">
            <ArticleCard
                cover={<CoverPlaceholder />}
                title={<ArticleCardTitle title={ARTICLE_CARD_SAMPLES.title} className="text-[18px]" />}
                author={<AuthorRow />}
                onClick={() => setClicks((count) => count + 1)}
            />
            <p className="mt-2 text-xs text-third">card handled {clicks} click(s)</p>
        </div>
    );
});
