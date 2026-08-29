'use client';

import { ArticleExcerptPreview } from '@dimensiondev/ui/ArticleExcerptPreview';
import { memo } from 'react';

export const ARTICLE_EXCERPT_PREVIEW_SAMPLES = {
    timeline: `激动人心的 Trailblazers 赛季即将开启。第四季将于**6 月 16 日 12:00:00 UTC（中午）**结束。

## 欢迎来到第五季，开拓者！

- **第五赛季开始时间：** 6月16日 12:00:01 UTC
- **奖励池：**约 300 万 TAIKO

**这将为活跃的社区成员带来许多机会。**保持活跃，不要错过惊喜。`,
    mixed: `# Hello

The **rest** of the article, with *italic* words and a list:

- one
- two
`,
} as const;

export const ArticleExcerptPreviewDemo = memo(function ArticleExcerptPreviewDemo({ markdown }: { markdown: string }) {
    return (
        <div className="w-full max-w-[510px]">
            <ArticleExcerptPreview markdown={markdown} />
        </div>
    );
});
