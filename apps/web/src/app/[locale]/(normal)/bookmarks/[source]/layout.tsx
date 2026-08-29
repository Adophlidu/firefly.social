import { Source, SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { TimelineTitle } from '@dimensiondev/ui/TimelineTitle';
import { classNames } from '@dimensiondev/utils/classNames';
import { msg } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { notFound } from 'next/navigation.js';

import { BookmarkSourceTabs } from '#/app/[locale]/(normal)/bookmarks/[source]/BookmarkSourceTabs.js';
import { SignedIn } from '#/components/SignedIn.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { isBookmarkSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { setupLocaleFromParams } from '#/i18n/static.js';

const BOOKMARK_SOURCE_PARAMS: SourceInURL[] = [
    SourceInURL.Lens,
    SourceInURL.Farcaster,
    SourceInURL.Bsky,
    SourceInURL.Tokens,
    SourceInURL.Predictions,
    SourceInURL.Article,
    SourceInURL.DAOs,
];

export function generateStaticParams() {
    return BOOKMARK_SOURCE_PARAMS.map((source) => ({ source }));
}

export async function generateMetadata() {
    return createSiteMetadata('/bookmarks', {
        title: await createPageTitleSSR(msg`Bookmarks`),
    });
}

interface Props extends LayoutProps<{ source: string; locale: string }> {}

export default async function Layout(props: Props) {
    const params = await props.params;
    setupLocaleFromParams(params.locale);

    const source = resolveSourceFromUrlNoFallback(params.source);
    if (!source || !isBookmarkSource(source)) notFound();

    return (
        <div className="flex w-full grow flex-col">
            <SignedIn>
                <div className="sticky top-[54px] z-20 bg-primaryBottom md:top-0">
                    <TimelineTitle title={<Trans>Bookmarks</Trans>} />
                    <div className="px-4">
                        <BookmarkSourceTabs source={source} />
                    </div>
                </div>
            </SignedIn>
            <div className={classNames('flex grow flex-col', source !== Source.Tokens ? 'px-4' : null)}>
                {props.children}
            </div>
        </div>
    );
}
