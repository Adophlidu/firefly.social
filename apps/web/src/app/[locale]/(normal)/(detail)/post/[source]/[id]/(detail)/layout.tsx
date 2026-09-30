import type { SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { Trans } from '@lingui/react/macro';
import type { Metadata } from 'next';

import { PostDetailAskChat } from '#/app/[locale]/(normal)/(detail)/post/[source]/[id]/(detail)/PostDetailAskChat.js';
import { Comeback } from '#/components/Comeback.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { isSocialSourceInUrl } from '#/helpers/isSource.js';
import { getPostPageMetadata } from '#/providers/firefly/metadata/getPostPageMetadata.js';

interface Props extends LayoutProps<{ id: string; source: string; locale: string }> {}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { source, id } = await props.params;
    const typedSource = source as SourceInURL;
    const pathname = `/post/${source}/${id}`;

    if (!isSocialSourceInUrl(typedSource)) {
        return createSiteMetadata(pathname);
    }

    return getPostPageMetadata(typedSource, id, pathname);
}

export default function Layout(props: Props) {
    return (
        <>
            <header className="sticky top-0 z-40 flex items-center border-b border-line bg-primaryBottom px-4 py-[18px]">
                <Comeback className="mr-8" />
                <h2 className="text-xl font-black leading-6">
                    <Trans>Details</Trans>
                </h2>
                <PostDetailAskChat />
            </header>
            {props.children}
        </>
    );
}
