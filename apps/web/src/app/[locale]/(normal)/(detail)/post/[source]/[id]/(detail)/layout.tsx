import type { SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { Trans } from '@lingui/react/macro';
import type { Metadata } from 'next';

import { DetailHeader } from '#/components/DetailHeader.js';
import { SignedOutGetAppCard } from '#/components/DownloadApp/SignedOutGetAppCard.js';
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
            <DetailHeader title={<Trans>Details</Trans>} />
            {props.children}
            <SignedOutGetAppCard />
        </>
    );
}
