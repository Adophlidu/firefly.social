'use client';

import { ArticleCardTitle } from '@dimensiondev/ui/ArticleCardTitle';
import { memo } from 'react';

const LONG_TITLE =
    'Trailblazers Season 5 is live — rewards, leaderboard changes, and everything the new activity multiplier means for daily contributors';

export const ArticleCardTitleDemo = memo(function ArticleCardTitleDemo({
    size,
}: {
    size: 'text-[18px]' | 'text-base';
}) {
    return (
        <div className="w-full max-w-[510px] rounded-2xl border border-secondaryLine bg-bg p-3 text-left text-main">
            <ArticleCardTitle title="A short headline" className={size} />
            <div className="mt-3">
                <ArticleCardTitle title={LONG_TITLE} className={size} />
            </div>
        </div>
    );
});
