'use client';

import { MuteType, Source } from '@dimensiondev/enums';

import { MutedListPage } from '@/app/[locale]/(settings)/settings/mutes/[source]/[type]/pages/MutedListPage.js';
import { useMuteMenuList } from '@/hooks/useMuteMenuList.js';

export default function Page() {
    const muteMenuList = useMuteMenuList();
    const currentMenu = muteMenuList.find((menu) => menu.type === MuteType.Wallet);
    if (!currentMenu || currentMenu.shouldHide()) return null;

    return <MutedListPage name={currentMenu.name} type={MuteType.Wallet} source={Source.Firefly} />;
}
