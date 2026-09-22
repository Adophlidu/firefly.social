'use client';

import type { BookmarkSource, SourceInURL } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import type { LayoutProps } from '@dimensiondev/types';
import { Loading } from '@dimensiondev/ui/Loading';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Suspense, use } from 'react';

import { ArticleBookmarkList } from '#/app/[locale]/(normal)/(tabs)/bookmarks/ArticleBookmarkList.js';
import { BookmarkList } from '#/app/[locale]/(normal)/(tabs)/bookmarks/BookmarkList.js';
import { PredictionBookmarkList } from '#/app/[locale]/(normal)/(tabs)/bookmarks/PredictionBookmarkList.js';
import { TokenBookmarkList } from '#/app/[locale]/(normal)/(tabs)/bookmarks/TokenBookmarkList.js';
import { ErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { SnapshotBookmarkList } from '#/components/Snapshot/SnapshotBookmarkList.js';
import { resolveSource } from '#/helpers/resolveSource.js';

function BookmarkListContent({ source }: { source: BookmarkSource }) {
    switch (source) {
        case Source.DAOs:
            return <SnapshotBookmarkList />;
        case Source.Article:
            return <ArticleBookmarkList />;
        case Source.Tokens:
            return <TokenBookmarkList />;
        case Source.Prediction:
            return <PredictionBookmarkList />;
        case Source.Farcaster:
        case Source.Lens:
        case Source.Bsky:
            return <BookmarkList source={source} />;

        default:
            safeUnreachable(source);
            return null;
    }
}

interface Props extends LayoutProps<{ source: SourceInURL }> {}

export default function Page(props: Props) {
    const params = use(props.params);
    const mounted = useMounted();
    const source = resolveSource(params.source) as BookmarkSource;

    if (!mounted) return null;

    return (
        <ErrorBoundary>
            <Suspense fallback={<Loading />}>
                <BookmarkListContent source={source} />
            </Suspense>
        </ErrorBoundary>
    );
}
