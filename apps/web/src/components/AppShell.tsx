'use client';

import { Agent } from '@dimensiondev/enums';
import { memo, type ReactNode } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import { SideBar } from '#/components/SideBar/index.js';

interface AppShellFrameProps {
    children: ReactNode;
}

/**
 * The 1265px centered column every non-whiteboard page renders into on lg.
 * Chat's media viewer is a descendant; when it mounts, grow to the viewport so
 * the preview can sit on the right edge instead of eating the message list
 * while the side margins stay empty.
 */
export const AppShellFrame = memo(function AppShellFrame({ children }: AppShellFrameProps) {
    return (
        <div className="m-auto flex w-full md:min-h-screen lg:w-[1265px] lg:transition-[width] lg:duration-300 lg:ease-in-out lg:[&:has([data-media-viewer])]:w-full">
            {children}
        </div>
    );
});

interface AppShellProps {
    children: ReactNode;
    /** The Event shell renders its own navigation sidebar. */
    sidebar?: boolean;
    /** Perpetuals collapses the navigation sidebar to icons. */
    compactSidebar?: boolean;
}

/**
 * The visual chrome shared by the in-app route groups: the centered frame
 * with the navigation sidebar. Each group layout renders its own instance;
 * the browser-only singletons live above the groups in `AppServices`.
 */
export const AppShell = memo(function AppShell({ children, sidebar = true, compactSidebar = false }: AppShellProps) {
    const agent = useAgent();

    return (
        <AppShellFrame>
            {children}
            {sidebar && agent !== Agent.FireflyApp ? <SideBar compact={compactSidebar} /> : null}
        </AppShellFrame>
    );
});
