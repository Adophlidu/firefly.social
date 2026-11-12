import { ClubType, SearchType, SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { isValidEnumValue } from '@dimensiondev/utils/isValidEnumValue';
import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { last } from 'lodash-es';
import { notFound, redirect } from 'next/navigation.js';

import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { resolveSearchUrl } from '#/helpers/resolveSearchUrl.js';

const resolveSearchTypeTitle = createLookupTableResolver<SearchType, MessageDescriptor>(
    {
        [SearchType.Profiles]: msg`Search user`,
        [SearchType.Posts]: msg`Search post`,
        [SearchType.Channels]: msg`Search channel`,
        [SearchType.Prediction]: msg`Search predictions`,
        [SearchType.Tokens]: msg`Search token`,
        [SearchType.Clubs]: msg`Search clubs`,
    },
    msg`Search`,
);

const ENABLED_SINGLE_SEARCH_TYPES = [SearchType.Profiles, SearchType.Tokens, SearchType.Prediction];
const ENABLED_DOUBLE_SEARCH_TYPES = [SearchType.Profiles, SearchType.Posts];
const ENABLED_SOURCES = [SourceInURL.Farcaster, SourceInURL.Lens, SourceInURL.Twitter, SourceInURL.Bsky, SourceInURL.X];

function checkSlug(slug: string[]) {
    if (slug.length === 1) {
        return ENABLED_SINGLE_SEARCH_TYPES.includes(slug[0] as SearchType);
    }

    if (slug.length === 2 && slug[0] === SearchType.Clubs) {
        return isValidEnumValue(slug[1], ClubType);
    }

    if (slug.length === 2) {
        return (
            ENABLED_SOURCES.includes(slug[0] as SourceInURL) &&
            ENABLED_DOUBLE_SEARCH_TYPES.includes(slug[1] as SearchType)
        );
    }

    return false;
}

type Props = LayoutProps<{ slug: string[] }>;

export async function generateMetadata(props: Props) {
    const { slug } = await props.params;

    // Search results are query-driven and thin for Google (GSC Soft 404). Always
    // noindex and collapse every typed path onto a single /search canonical.
    // Layouts cannot read `?q=` — path-level robots covers those variants.
    const title = checkSlug(slug)
        ? await createPageTitleSSR(resolveSearchTypeTitle(last(slug) as SearchType))
        : await createPageTitleSSR(msg`Search`);

    return createSiteMetadata('/search', {
        title,
        robots: { index: false, follow: false },
    });
}

export default async function Layout(props: Props) {
    const params = await props.params;

    if (params.slug[1] === SearchType.Channels) {
        // A layout never receives searchParams, so the original `q` cannot be preserved here.
        // https://nextjs.org/docs/app/api-reference/file-conventions/layout#query-params
        redirect(resolveSearchUrl('', SearchType.Clubs));
    }

    if (!checkSlug(params.slug)) notFound();

    return <div>{props.children}</div>;
}
