import type { SocialSourceInURL } from '@dimensiondev/enums';
import { Source, SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps, SearchProps } from '@dimensiondev/types';
import { Loading } from '@dimensiondev/ui/Loading';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { Trans } from '@lingui/react/macro';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation.js';
import { Suspense } from 'react';

import { Comeback } from '#/components/Comeback.js';
import { ArticleMarkup } from '#/components/Markup/ArticleMarkup.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { isSocialSourceInUrl } from '#/helpers/isSource.js';
import { resolvePostUrl } from '#/helpers/resolvePostUrl.js';
import { setupLocaleFromParams } from '#/i18n/static.js';
import { getArticleById } from '#/providers/firefly/article/getArticleById.js';
import { getFireflyArticlePageMetadata } from '#/providers/firefly/metadata/getFireflyArticlePageMetadata.js';
import { getPostPageMetadata } from '#/providers/firefly/metadata/getPostPageMetadata.js';

// Reads ?s= / ?source= searchParams, so this route is fully dynamic. Do NOT add
// `revalidate`: it makes Next attempt ISR prerenders that bail out with
// DYNAMIC_SERVER_USAGE on every request (the page renders dynamically regardless).
type Props = LayoutProps<{ source: SocialSourceInURL; locale: string }> &
    SearchProps<{ s?: SocialSourceInURL; source?: SocialSourceInURL }>;

export async function generateMetadata(props: Props): Promise<Metadata> {
    const searchParams = await props.searchParams;
    const params = await props.params;

    // Article metadata: /post/{articleId}?s={source}
    if (searchParams.s && isSocialSourceInUrl(searchParams.s)) {
        const pathname = `/post/${params.source}?s=${searchParams.s}`;
        return getFireflyArticlePageMetadata(params.source, searchParams.s, pathname);
    }

    // Existing post redirect metadata
    const pathname = `/post/${params.source}?${new URLSearchParams(searchParams as Record<string, string>).toString()}`;
    return searchParams.source && isSocialSourceInUrl(searchParams.source)
        ? getPostPageMetadata(searchParams.source, params.source, pathname)
        : createSiteMetadata(pathname);
}

export default function Page(props: Props) {
    return (
        <Suspense fallback={<Loading className="!min-h-[unset] flex-1 py-2" />}>
            <PostEntryContent {...props} />
        </Suspense>
    );
}

async function PostEntryContent(props: Props) {
    const searchParams = await props.searchParams;
    const params = await props.params;
    setupLocaleFromParams(params.locale);

    // Article handling: /post/{articleId}?s={source}
    if (searchParams.s) {
        const source = searchParams.s;
        const id = params.source;
        // Currently only supports Bsky
        if (source !== SourceInURL.Bsky) notFound();
        // only match firefly post id
        if (!id.startsWith('ff-')) notFound();

        const article = await getArticleById(id);

        if (!article) {
            notFound();
        }
        const postId = article.customPayload?.posts.find((post) => !!post.postId)?.postId;

        if (postId) {
            const postUrl = resolvePostUrl(Source.Bsky, postId);

            if (postUrl) {
                redirect(postUrl);
            }
        } else {
            return (
                <>
                    <header className="sticky top-0 z-40 flex items-center border-b border-line bg-primaryBottom px-4 py-[18px]">
                        <Comeback className="mr-8" />
                        <h2 className="text-xl font-black leading-6">
                            <Trans>Details</Trans>
                        </h2>
                    </header>
                    <article>
                        <ArticleMarkup>{article.content}</ArticleMarkup>
                    </article>
                </>
            );
        }
    }

    // Existing post redirect handling: /post/{postId}?source={source}
    if (!searchParams.source) notFound();
    if (!isSocialSourceInUrl(params.source)) {
        redirect(resolvePostUrl(resolveSocialSource(searchParams.source), params.source));
    }
    notFound();
}
