import type { SocialSourceInURL } from '@dimensiondev/enums';
import { ChannelTabType, Source, SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps, SearchProps } from '@dimensiondev/types';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation.js';

import { ChannelContentList } from '#/components/Channel/ChannelContentList.js';
import { ChannelProvider } from '#/components/Channel/ChannelProvider.js';
import { TimelineInlineCompose } from '#/components/Compose/TimelineInlineCompose.js';
import { NoSSR } from '#/components/NoSSR.js';
import { getChannelPageData } from '#/providers/firefly/metadata/getChannelPageData.js';
import { getChannelPageMetadata } from '#/providers/firefly/metadata/getChannelPageMetadata.js';

type Props = LayoutProps<{
    id: string;
    source: SocialSourceInURL;
    type: ChannelTabType;
}> &
    SearchProps<{
        source: SocialSourceInURL;
    }>;

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { source = SourceInURL.Farcaster, id } = await props.params;
    return getChannelPageMetadata(source, id, `/club/${source}/${id}`);
}

export default async function Page(props: Props) {
    const { source, id, type } = await props.params;
    const resolvedSource = resolveSocialSource(source);

    if (resolvedSource === Source.Lens && !isValidAddressEthereum(id)) notFound();

    const channel = await getChannelPageData(source, id);
    if (!channel) notFound();

    return (
        <NoSSR mode="mounted">
            <ChannelProvider channel={channel}>
                {type === ChannelTabType.Posts ? <TimelineInlineCompose channel={channel} /> : null}
                <ChannelContentList type={type} channel={channel} />
            </ChannelProvider>
        </NoSSR>
    );
}
