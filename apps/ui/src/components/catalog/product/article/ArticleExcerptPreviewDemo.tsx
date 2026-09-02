'use client';

import { ArticleExcerptPreview } from '@dimensiondev/ui/ArticleExcerptPreview';
import { memo } from 'react';

export const ArticleExcerptPreviewDemo = memo(function ArticleExcerptPreviewDemo({ markdown }: { markdown: string }) {
    return (
        <div className="w-full max-w-[510px]">
            <ArticleExcerptPreview markdown={markdown} />
        </div>
    );
});
