import { useMounted } from '@dimensiondev/hooks/useMounted';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { Menu } from '#/components/SideBar/Menu.js';
import { SideBarLogo } from '#/components/SideBar/SidebarLogo.js';
import { dynamic } from '#/esm/dynamic.js';
import { useFestiveSkin } from '#/hooks/useFestiveSkin.js';
import { useHomeUrl } from '#/hooks/useHomeUrl.js';

// Loaded only while the Christmas skin is on, so the rest of the year ships none of it.
const FestiveGarland = dynamic(() => import('@dimensiondev/ui/festive/FestiveGarland').then((m) => m.FestiveGarland), {
    ssr: false,
});

export const SideBarForDesktop = memo(function SideBarForDesktop({ compact = false }: { compact?: boolean }) {
    // Entrance fades in SidebarMode.css are gated on this attribute so the first paint never fades.
    const mounted = useMounted();
    const homeUrl = useHomeUrl();
    const festive = useFestiveSkin();

    // The width comes from the app shell's `--sidebar-width`, which the content column also
    // reads for its left padding, and animates between the modes (globals.css, while the shell
    // carries data-sidebar-motion). The content inside keeps the
    // expanded width and the same padding in both modes, so nothing reflows while the rail
    // moves: the rail clips it (`clip`, not `hidden`, so focusing a link cannot scroll the
    // clipped content sideways), the labels fade, and every icon stays on the expanded menu's
    // 46px/58px axis.
    return (
        <aside
            data-sidebar
            data-sidebar-mode={compact ? 'compact' : 'expanded'}
            data-sidebar-animate={mounted ? '' : undefined}
            className="fixed inset-y-0 z-30 flex h-svh min-h-[626px] w-[var(--sidebar-width)] flex-col overflow-x-clip border-r border-line max-md:hidden"
        >
            <div className="flex w-[var(--sidebar-expanded-width)] grow flex-col gap-y-4 px-3 lg:px-6">
                {/* 19px puts the 31px flame's centre on the icon axis (8px row inset + 16px cell padding + 10px). */}
                <header className="flex h-16 shrink-0 items-center pl-[19px]">
                    <Link href={homeUrl} aria-label="Firefly">
                        <SideBarLogo />
                    </Link>
                </header>
                <Menu collapsed={compact} />
            </div>
            {/* String lights along the top edge (Christmas skin). Laid out at the expanded width like
                the content above, and gone with the labels in the compact rail. */}
            {festive ? <FestiveGarland className="sidebar-expanded-only" /> : null}
        </aside>
    );
});
