'use client';

import { ExploreIcon } from '@dimensiondev/icons/ExploreIcon';
import { HomeIcon } from '@dimensiondev/icons/HomeIcon';
import { NotificationIcon } from '@dimensiondev/icons/NotificationIcon';
import { TradeIcon } from '@dimensiondev/icons/TradeIcon';
import { UserIcon } from '@dimensiondev/icons/UserIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { MobileTabBar, type MobileTabBarItem } from '@dimensiondev/ui/MobileTabBar';
import { memo, useState } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

interface MobileTabBarDemoProps {
    signedOut?: boolean;
    translucent?: boolean;
}

export const MobileTabBarDemo = memo(function MobileTabBarDemo({
    signedOut = false,
    translucent = false,
}: MobileTabBarDemoProps) {
    const [activeKey, setActiveKey] = useState('home');

    const link = (key: string, label: string, icon: MobileTabBarItem['icon']): MobileTabBarItem => ({
        key,
        label,
        icon,
        onClick: () => setActiveKey(key),
    });

    const items: MobileTabBarItem[] = signedOut
        ? [
              link('home', 'Home', HomeIcon),
              link('trade', 'Trade', TradeIcon),
              link('explore', 'Explore', ExploreIcon),
              { key: 'sign-in', label: 'Sign in', icon: UserIcon, prominent: true },
          ]
        : [
              link('home', 'Home', HomeIcon),
              link('trade', 'Trade', TradeIcon),
              { ...link('wallet', 'Wallet', WalletIcon), onClick: undefined },
              link('explore', 'Explore', ExploreIcon),
              { ...link('notifications', 'Notifications, 3 unread', NotificationIcon), badge: 3 },
          ];

    return (
        // The bar is position: fixed; the transform makes this frame its containing block.
        <div className="relative h-40 w-full max-w-[393px] overflow-hidden rounded-xl border border-line bg-[repeating-linear-gradient(0deg,transparent_0_23px,rgb(127_127_127/0.25)_23px_24px)] [transform:translateZ(0)]">
            <MobileTabBar
                items={items}
                activeKey={activeKey}
                LinkComponent={DemoAnchor}
                translucent={translucent}
                label="Primary"
            />
        </div>
    );
});
