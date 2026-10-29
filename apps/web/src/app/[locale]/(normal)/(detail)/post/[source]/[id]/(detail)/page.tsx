import type { SocialSourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { Trans } from '@lingui/react/macro';
import { notFound } from 'next/navigation.js';

import { PageDetail } from '#/app/[locale]/(normal)/(detail)/post/[source]/[id]/(detail)/client.js';
import { DetailHeader } from '#/components/DetailHeader.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isSocialSourceInUrl } from '#/helpers/isSource.js';
import { isValidPostId } from '#/helpers/postId.js';
import { setupLocaleFromParams } from '#/i18n/static.js';
import { getPostDetailPageData } from '#/providers/firefly/metadata/getPostDetailPageData.js';

interface Props extends LayoutProps<{ id: string; source: SocialSourceInURL; locale: string }> {}

export default async function Page(props: Props) {
    const params = await props.params;
    setupLocaleFromParams(params.locale);
    if (!isSocialSourceInUrl(params.source)) notFound();

    const source = resolveSocialSource(params.source);

    if (!isValidPostId(source, params.id)) {
        notFound();
    }

    const { post, unauthorized, tweetUnavailable } = await getPostDetailPageData(source, params.id);

    if (!post && !unauthorized) {
        if (isRequestedLoginSource(source)) {
            return (
                <article className="min-h-screen">
                    <DetailHeader title={<Trans>Sign in to unlock</Trans>} bordered={false} />
                    <NotLoginFallback source={source} />
                </article>
            );
        }
        notFound();
    }

    return <PageDetail id={params.id} source={source} initialPost={post ?? null} clientOnly={tweetUnavailable} />;
}
