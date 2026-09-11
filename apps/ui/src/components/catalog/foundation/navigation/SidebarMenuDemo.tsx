'use client';

import ExploreSelectedIcon from '@dimensiondev/assets/explore.selected.svg';
import ExploreIcon from '@dimensiondev/assets/explore.svg';
import HomeSelectedIcon from '@dimensiondev/assets/home.selected.svg';
import HomeIcon from '@dimensiondev/assets/home.svg';
import MessagesSelectedIcon from '@dimensiondev/assets/messages.selected.svg';
import MessagesIcon from '@dimensiondev/assets/messages.svg';
import SettingsSelectedIcon from '@dimensiondev/assets/setting.selected.svg';
import SettingsIcon from '@dimensiondev/assets/setting.svg';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { type ComponentType, type SVGProps, useState } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

interface SidebarMenuItemConfig {
    key: string;
    label: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
    SelectedIcon: ComponentType<SVGProps<SVGSVGElement>>;
}

const ITEMS: SidebarMenuItemConfig[] = [
    { key: 'home', label: 'Home', Icon: HomeIcon, SelectedIcon: HomeSelectedIcon },
    { key: 'explore', label: 'Explore', Icon: ExploreIcon, SelectedIcon: ExploreSelectedIcon },
    { key: 'messages', label: 'Messages', Icon: MessagesIcon, SelectedIcon: MessagesSelectedIcon },
    { key: 'settings', label: 'Settings', Icon: SettingsIcon, SelectedIcon: SettingsSelectedIcon },
];

/**
 * Every row swaps to its solid "selected" icon on hover AND on the active route — never one
 * without the other. Click a row to move the active state; hover any row to see it preview
 * the same solid icon it would show if it were active.
 */
export function SidebarMenuDemo() {
    const [selected, setSelected] = useState('messages');

    return (
        <div className="w-56 rounded-lg border border-secondaryLine p-1 [&_.sidebar-nav-link:hover>span]:bg-lightBg">
            {ITEMS.map(({ key, label, Icon, SelectedIcon }) => {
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
                                <Icon
                                    width={20}
                                    height={20}
                                    className={isSelected ? 'hidden' : 'block group-hover:hidden'}
                                />
                                <SelectedIcon
                                    width={20}
                                    height={20}
                                    className={isSelected ? 'block' : 'hidden group-hover:block'}
                                />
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
