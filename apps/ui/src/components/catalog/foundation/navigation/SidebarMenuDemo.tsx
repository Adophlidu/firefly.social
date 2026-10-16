'use client';

import ExploreSelectedIcon from '@dimensiondev/assets/explore.selected.svg';
import HomeSelectedIcon from '@dimensiondev/assets/home.selected.svg';
import MessagesSelectedIcon from '@dimensiondev/assets/messages.selected.svg';
import SettingsSelectedIcon from '@dimensiondev/assets/setting.selected.svg';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { SidebarMenuIcon, type SidebarMenuIconName } from '@dimensiondev/ui/SidebarMenuIcon';
import { type ComponentType, type SVGProps, useState } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

interface SidebarMenuItemConfig {
    key: SidebarMenuIconName;
    label: string;
    SelectedIcon: ComponentType<SVGProps<SVGSVGElement>>;
}

const ITEMS: SidebarMenuItemConfig[] = [
    { key: 'home', label: 'Home', SelectedIcon: HomeSelectedIcon },
    { key: 'explore', label: 'Explore', SelectedIcon: ExploreSelectedIcon },
    { key: 'messages', label: 'Messages', SelectedIcon: MessagesSelectedIcon },
    { key: 'settings', label: 'Settings', SelectedIcon: SettingsSelectedIcon },
];

/**
 * The active route shows the solid icon; every other row shows its SidebarMenuIcon outline, which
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
                                {isSelected ? <SelectedIcon width={20} height={20} /> : <SidebarMenuIcon name={key} />}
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
