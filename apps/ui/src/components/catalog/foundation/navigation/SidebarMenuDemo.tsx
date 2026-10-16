'use client';

import type { IconComponent } from '@dimensiondev/icons/createIcon';
import { ExploreIcon } from '@dimensiondev/icons/ExploreIcon';
import { HomeIcon } from '@dimensiondev/icons/HomeIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { SidebarMenuIcon, type SidebarMenuIconName } from '@dimensiondev/ui/SidebarMenuIcon';
import { useState } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

interface SidebarMenuItemConfig {
    key: SidebarMenuIconName;
    label: string;
    SelectedIcon: IconComponent;
}

const ITEMS: SidebarMenuItemConfig[] = [
    { key: 'home', label: 'Home', SelectedIcon: HomeIcon },
    { key: 'explore', label: 'Explore', SelectedIcon: ExploreIcon },
    { key: 'messages', label: 'Messages', SelectedIcon: MailIcon },
    { key: 'settings', label: 'Settings', SelectedIcon: SettingsIcon },
];

/**
 * The active route shows the icon's filled style; every other row shows its SidebarMenuIcon outline, which
 * plays its own one-shot motion when the row is hovered (BaseMenuItem drives the trigger). Click a
 * row to move the active state.
 */
export function SidebarMenuDemo() {
    const [selected, setSelected] = useState('messages');

    return (
        <div className="w-56 rounded-lg border border-secondaryLine p-1 [&_.sidebar-nav-link:hover>span]:bg-lightBg">
            {ITEMS.map(({ key, label, SelectedIcon }) => {
                const isSelected = selected === key;
                return (
                    <BaseMenuItem
                        key={key}
                        href={`/${key}`}
                        isSelected={isSelected}
                        collapsed={false}
                        menuName={label}
                        icon={
                            <span className="relative flex size-5 items-center justify-center">
                                {isSelected ? (
                                    <SelectedIcon variant="filled" width={20} height={20} />
                                ) : (
                                    <SidebarMenuIcon name={key} />
                                )}
                            </span>
                        }
                        LinkComponent={DemoAnchor}
                        onClick={() => setSelected(key)}
                    />
                );
            })}
        </div>
    );
}
