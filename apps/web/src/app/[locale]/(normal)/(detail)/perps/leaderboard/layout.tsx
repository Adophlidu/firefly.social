import type { LayoutProps } from '@dimensiondev/types';
import { msg } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { DetailHeader } from '#/components/DetailHeader.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { setupLocaleFromParams } from '#/i18n/static.js';

interface Props extends LayoutProps<{ locale: string }> {}

export async function generateMetadata() {
    return createSiteMetadata(RouteResolver.perpsLeaderboard(), {
        title: await createPageTitleSSR(msg`Perps Leaderboard`),
    });
}

export default async function PerpsLeaderboardLayout(props: Props) {
    const { locale } = await props.params;
    setupLocaleFromParams(locale);

    return (
        <div>
            <DetailHeader className="z-30" title={<Trans>Perps Leaderboard</Trans>} />
            <div className="flex grow flex-col">{props.children}</div>
        </div>
    );
}
