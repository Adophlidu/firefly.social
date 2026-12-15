'use client';

import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { cn } from '@dimensiondev/utils/cn';
import { useSelectedLayoutSegments } from 'next/navigation.js';
import { memo, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import { SideBar } from '#/components/SideBar/index.js';
import { ASIDE_HIDDEN_HINT_MEDIA_QUERY } from '#/helpers/asideHiddenHint.js';
import { type AppShellSidebar, resolveAppShellMode } from '#/helpers/resolveAppShellMode.js';
import { useIsWalletAttached } from '#/hooks/useDockLayout.js';

// Band where an attached wallet on a standard three-column page keeps the right aside visible by
// folding the navigation rail from 289px to 101px (paired with globals.css).
const WALLET_ATTACHED_COMPACT_MEDIA_QUERY = '(min-width: 1382px) and (not (min-width: 1666px))';

/**
 * The navigation sidebar's width per mode, published as `--sidebar-width` on
 * the frame: the fixed sidebar reads it for its own width and the content
 * column for its left padding, so the two can never disagree and animate as
 * one. `--sidebar-expanded-width` is the width the sidebar lays its content
 * out at in both modes. Below `md` the sidebar is hidden and the column
 * starts at the edge.
 */
const SIDEBAR_WIDTH: Record<AppShellSidebar, string> = {
    expanded: 'md:[--sidebar-width:var(--sidebar-expanded-width)]',
    // The icon axis (46px / 58px) is set by the expanded menu's inset, so the compact rail
    // is trimmed on the right only: 33px past the icon on lg, close to md's 37px.
    compact: 'md:[--sidebar-width:93px] lg:[--sidebar-width:101px]',
    none: '',
};

const SIDEBAR_MOTION_MS = 300;

/**
 * True from the render that changes the sidebar mode until the motion has
 * played out. The frame carries it as `data-sidebar-motion`, and only then
 * do the rail's width and the column's padding transition (globals.css): a
 * resize across a breakpoint snaps like the rest of the layout instead of
 * dragging the column behind a sidebar that just appeared.
 */
function useSidebarMotion(sidebar: AppShellSidebar) {
    const [settled, setSettled] = useState(sidebar);
    const moving = settled !== sidebar;

    useEffect(() => {
        if (!moving) return;
        const timer = setTimeout(() => setSettled(sidebar), SIDEBAR_MOTION_MS);
        return () => clearTimeout(timer);
    }, [moving, sidebar]);

    return moving;
}

/**
 * Fade the content column in when the sidebar changes width. The column's
 * padding and the sidebar animate together, but the page inside is new (the
 * group changed) and would otherwise pop in at full opacity while its width
 * is still settling.
 */
function useContentFade(sidebar: AppShellSidebar) {
    const column = useRef<HTMLDivElement>(null);
    const previous = useRef(sidebar);

    useLayoutEffect(() => {
        const from = previous.current;
        previous.current = sidebar;
        if (from === sidebar || from === 'none' || sidebar === 'none') return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        column.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SIDEBAR_MOTION_MS, easing: 'ease-out' });
    }, [sidebar]);

    return column;
}

interface AppShellProps {
    children: ReactNode;
}

/**
 * The visual chrome shared by the route groups, mounted once in `LayoutBody`
 * above every group: the 1265px centered frame every non-whiteboard page
 * renders into on lg, the navigation sidebar and the content column the group
 * layouts fill. Because it sits above the groups, a navigation between two
 * groups changes its mode instead of remounting it, and the router's hidden
 * bfcache of previous groups holds no second copy of the sidebar. The mode
 * comes from the router's segment tree (`resolveAppShellMode`), never from
 * the pathname.
 *
 * Chat's media viewer is a descendant of the frame; when it mounts, the frame
 * grows to the viewport so the preview can sit on the right edge instead of
 * eating the message list while the side margins stay empty.
 *
 * The fold: below the aside's 1024px breakpoint (`asideHiddenHint`; iPad portrait, narrow
 * windows) the route's `expanded` mode renders as `compact` — there is no right column next to
 * the shell there, so the rail folds like perps'. The route's own mode still drives the motion
 * hooks below: the fold tracks the viewport, so crossing the breakpoint snaps like the rest of
 * the layout instead of playing the route-change choreography.
 */
export const AppShell = memo(function AppShell({ children }: AppShellProps) {
    const agent = useAgent();
    const mode = resolveAppShellMode(useSelectedLayoutSegments(), agent);
    const segments = useSelectedLayoutSegments();
    // The fold (see the docblock above). It applies to the presentation only — the hooks
    // below keep the route's mode so a viewport crossing snaps instead of animating.
    const asideHidden = useMediaQuery(ASIDE_HIDDEN_HINT_MEDIA_QUERY);
    const isWalletAttached = useIsWalletAttached();
    const isWalletCompactBand = useMediaQuery(WALLET_ATTACHED_COMPACT_MEDIA_QUERY);
    const isNormalGroup = segments[0] === '(normal)';
    const isPredictionEventDetail = isNormalGroup && segments[2] === 'polymarket' && segments[3] === 'event';
    const foldForAttachedWallet = isWalletAttached && isNormalGroup && !isPredictionEventDetail && isWalletCompactBand;
    const sidebar = (asideHidden || foldForAttachedWallet) && mode.sidebar === 'expanded' ? 'compact' : mode.sidebar;
    const moving = useSidebarMotion(mode.sidebar);
    const column = useContentFade(mode.sidebar);

    if (!mode.frame) return children;

    return (
        <div
            data-app-shell={sidebar}
            data-sidebar-motion={moving ? '' : undefined}
            // The dock (wallet drawer, launchers) reads this through --app-frame-max-width in
            // globals.css, so its container follows the frame to the viewport edge.
            data-app-shell-wide={mode.wide ? '' : undefined}
            className={cn(
                'm-auto flex w-full [--sidebar-width:0px] md:min-h-screen md:[--sidebar-expanded-width:235px] lg:transition-[width] lg:duration-300 lg:ease-in-out lg:[--sidebar-expanded-width:289px] lg:[&:has([data-media-viewer])]:w-full',
                mode.wide ? 'lg:w-full' : 'lg:w-[1265px]',
                SIDEBAR_WIDTH[sidebar],
            )}
        >
            <div ref={column} data-app-shell-column className="flex w-full min-w-0 pl-[var(--sidebar-width)]">
                {children}
            </div>
            {sidebar !== 'none' ? <SideBar compact={sidebar === 'compact'} /> : null}
        </div>
    );
});
