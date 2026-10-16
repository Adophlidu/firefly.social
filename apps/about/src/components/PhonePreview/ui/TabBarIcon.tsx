import type { IconComponent } from '@dimensiondev/icons/createIcon';
import { HomeIcon } from '@dimensiondev/icons/HomeIcon';
import { NotificationIcon } from '@dimensiondev/icons/NotificationIcon';
import { PredictionsIcon } from '@dimensiondev/icons/PredictionsIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';

import type { BottomTab } from '#/fixtures/phonePreview/shared.js';

/** Bottom tab icons: the app's own glyphs, outline for inactive and filled for active. */
const TAB_ICONS: Record<BottomTab, IconComponent> = {
    home: HomeIcon,
    search: SearchIcon,
    wallet: WalletIcon,
    predictions: PredictionsIcon,
    notifications: NotificationIcon,
};

export function TabBarIcon({ tab, active, size = 25 }: { tab: BottomTab; active: boolean; size?: number }) {
    const Icon = TAB_ICONS[tab];
    return (
        <Icon
            variant={active ? 'filled' : 'outline'}
            width={size}
            height={size}
            color={active ? '#ffffff' : '#9ea1b0'}
        />
    );
}
