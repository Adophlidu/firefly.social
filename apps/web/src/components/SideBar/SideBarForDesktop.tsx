import { PageRoute } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

import { IfPathname } from '#/components/IfPathname.js';
import { Link } from '#/components/Link.js';
import { Menu } from '#/components/SideBar/Menu.js';
import { SideBarLogo } from '#/components/SideBar/SidebarLogo.js';

const DesktopSidebar = memo(function DesktopSidebar({ compact = false }: { compact?: boolean }) {
    // Center compact icons on the expanded menu's 46px/58px axis, including the right border.
    return (
        <aside
            data-sidebar
            className={classNames('fixed inset-y-0 z-30 flex h-svh min-h-[626px] flex-col max-md:hidden', {
                'md:w-[93px] lg:w-[117px]': compact,
                'md:w-[235px] lg:w-[289px]': !compact,
            })}
        >
            <div
                className={classNames('flex grow flex-col gap-y-4 border-r border-line', {
                    'px-2': compact,
                    'px-3 lg:px-6': !compact,
                })}
            >
                <header
                    className={classNames('flex h-16 shrink-0 items-center', {
                        '-ml-1': !compact,
                        'justify-center': compact,
                    })}
                >
                    <Link href={PageRoute.Home}>
                        <SideBarLogo compact={compact} />
                    </Link>
                </header>
                <Menu collapsed={compact} />
            </div>
        </aside>
    );
});

export const SideBarForDesktop = memo(function SideBarForDesktop() {
    return (
        <IfPathname isOneOf={['/perpetuals']} otherwise={<DesktopSidebar />}>
            <DesktopSidebar compact />
        </IfPathname>
    );
});
