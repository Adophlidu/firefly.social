'use client';

import type { MuteType, SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { use } from 'react';

import { MutedListPage } from '#/app/[locale]/(settings)/settings/mutes/[source]/[type]/pages/MutedListPage.js';
import { useMuteMenuList } from '#/hooks/useMuteMenuList.js';

interface Props extends LayoutProps<{ source: SourceInURL; type: MuteType }> {}

export default function Page(props: Props) {
    const params = use(props.params);
    const { source, type } = params;

    const muteMenuList = useMuteMenuList();
    const currentMenu = muteMenuList.find((menu) => menu.type === type && resolveSourceInUrl(menu.source) === source);
    if (!currentMenu || currentMenu.shouldHide()) return null;

    return <MutedListPage name={currentMenu.name} type={type} source={currentMenu.source} />;
}
