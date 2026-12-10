import { Agent } from '@dimensiondev/enums';

export type AppShellSidebar = 'expanded' | 'compact' | 'none';

export interface AppShellMode {
    /** The centered 1265px frame; off for the pages that render edge to edge. */
    frame: boolean;
    sidebar: AppShellSidebar;
    /** The frame spans the viewport instead of stopping at 1265px (the perps trading terminal). */
    wide?: boolean;
}

const BARE: AppShellMode = { frame: false, sidebar: 'none' };
const FRAME: AppShellMode = { frame: true, sidebar: 'none' };
const EXPANDED: AppShellMode = { frame: true, sidebar: 'expanded' };
const TERMINAL: AppShellMode = { frame: true, sidebar: 'compact', wide: true };

/**
 * Which chrome the app shell renders for the current route, from the router's
 * segment tree (`useSelectedLayoutSegments()` in `[locale]/layout.tsx`, so the
 * first segment is the route group) and the embedding agent. The shell mounts
 * once above every group, so this is the single place that maps a group to its
 * shell: a renamed group fails the test next to this file instead of silently
 * losing its sidebar. Anything unknown, including the not-found boundary, gets
 * the default three-column shell.
 */
export function resolveAppShellMode(segments: readonly string[], agent: Agent | null): AppShellMode {
    const [group, section] = segments;

    // signup and the legal pages render edge to edge; frame, login, redirect and
    // telegram callbacks keep the centered frame without the navigation.
    if (group === '(whiteboard)') return section === '(internal)' ? FRAME : BARE;
    // The Firefly app renders its own navigation around the web view.
    if (agent === Agent.FireflyApp) return FRAME;
    // A Farcaster frame embeds the campaign page bare (see EventLayoutBody).
    if (agent === Agent.FarcasterFrame && group === '(event)') return FRAME;
    if (group === '(perps)') return TERMINAL;
    return EXPANDED;
}
