import { Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { connection } from 'next/server.js';
import { Suspense } from 'react';

import { getDiscoverPostsPageData } from '#/app/[locale]/(normal)/(home)/(discover)/posts/getDiscoverPostsPageData.js';
import { DiscoverPostList } from '#/components/Posts/DiscoverPostList.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata = createSiteMetadata('/posts');

export default function Posts() {
    // Stream a fallback while the feed loads instead of blocking this segment's render — the
    // upstream discover fetch (Lens + Farcaster) can take over a second.
    return (
        <Suspense fallback={<Loading className="!min-h-[unset] flex-1 py-2" />}>
            <DiscoverFeed />
        </Suspense>
    );
}

async function DiscoverFeed() {
    // Don't prerender this hole: the discover fetch and the list's request-scoped
    // client state cannot complete inside a build-time cache fill.
    await connection();
    // Anonymously prefetch the default (no-filter) discover feed so it ships in the streamed
    // HTML instead of being a client-only shell. The key must match DiscoverPostList's when
    // no source filter is selected: ['posts', Source.Posts, 'discover']. Relationship fields
    // (hasLiked, …) stay empty here; the client fills them in on mount.
    const initialFeedPage = await getDiscoverPostsPageData();

    return <DiscoverPostList source={Source.Posts} initialFeedPage={initialFeedPage} />;
}
