import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

function readSource(path: string) {
    return readFileSync(resolve(process.cwd(), path), 'utf8');
}

function listLayouts(dir: string): string[] {
    return readdirSync(resolve(process.cwd(), dir), { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return listLayouts(path);
        return entry.name === 'layout.tsx' ? [path] : [];
    });
}

describe('public Home feed SSR architecture', () => {
    it('scopes blocking URL state to normal routes without suspending the complete application', () => {
        const localeLayout = readSource('src/app/[locale]/layout.tsx');
        const normalLayout = readSource('src/app/[locale]/(normal)/layout.tsx');

        expect(localeLayout).toContain('<NuqsAdapter>{children}</NuqsAdapter>');
        expect(localeLayout).not.toContain('export const instant = false;');
        expect(localeLayout).not.toContain('<Suspense');
        expect(normalLayout).toContain('export const instant = false;');
    });

    it('allows only the dynamic Event detail route to block', () => {
        const eventLayout = readSource('src/app/[locale]/(event)/layout.tsx');
        const eventDetailLayout = readSource('src/app/[locale]/(event)/event/[name]/layout.tsx');

        expect(eventLayout).not.toContain('export const instant = false;');
        expect(eventDetailLayout).toContain('export const instant = false;');
    });

    it('allows the dynamic app-scan callback to block without changing the whiteboard shell', () => {
        const whiteboardLayout = readSource('src/app/[locale]/(whiteboard)/layout.tsx');
        const scanCallbackLayout = readSource(
            'src/app/[locale]/(whiteboard)/(internal)/redirect/login/scan/[session]/[otp]/layout.tsx',
        );

        expect(whiteboardLayout).not.toContain('export const instant = false;');
        expect(scanCallbackLayout).toContain('export const instant = false;');
    });

    it('does not mark Home feed pages as request-time before the cached Seed is ready', () => {
        const homeFeedPages = [
            'src/app/[locale]/(normal)/(tabs)/(home)/(discover)/posts/page.tsx',
            'src/app/[locale]/(normal)/(tabs)/(home)/(discover)/activities/page.tsx',
            'src/app/[locale]/(normal)/(tabs)/(home)/(discover)/predictions/page.tsx',
        ];

        for (const path of homeFeedPages) {
            const source = readSource(path);
            expect(source).toContain('export const instant = false;');
            expect(source).not.toContain('await io()');
        }
    });

    it('keeps the Events query clock behind a data-bearing boundary', () => {
        const eventsPage = readSource('src/app/[locale]/(event)/events/page.tsx');
        const eventsList = readSource('src/app/[locale]/(event)/events/EventsList.tsx');
        const eventsLoader = readSource('src/app/[locale]/(event)/events/getEventsListPageData.ts');

        expect(eventsPage).toContain(
            '<Suspense fallback={<EventsListFallback initialActivityListPage={initialActivityListPage} />}>',
        );
        expect(eventsPage).not.toContain("'use cache'");
        expect(eventsList).toContain('use(io());');
        expect(eventsList).toContain('<StaticListInPage');
        expect(eventsList).toContain('meta: { rscSeededByProp: true }');
        expect(eventsLoader).toContain("'use cache'");
    });

    it('isolates the search prediction URL state from the application shell', () => {
        const sidebarPage = readSource('src/app/[locale]/(normal)/@sidebar/(override)/search/prediction/page.tsx');

        expect(sidebarPage).toMatch(/<Suspense fallback=\{null\}>\s*<SearchPredictionFilterSidebar \/>\s*<\/Suspense>/);
    });

    it('shares the content column segments with the sidebar slot', () => {
        // A slot page only sees its own segments from useSelectedLayoutSegments, so the
        // shell publishes the content column's segments and WithinDiscover reads those.
        const normalLayout = readSource('src/app/[locale]/(normal)/layout.tsx');
        const withinDiscover = readSource('src/components/WithinDiscover.tsx');

        expect(normalLayout).toContain('<ContentSegmentsProvider>');
        expect(withinDiscover).toContain('useContentSegments()');
        expect(withinDiscover).not.toContain('useSelectedLayoutSegments');
    });

    it('mounts the app shell once, above every route group, in the mode its segment resolves to', () => {
        // The shell (frame, navigation sidebar, content column) lives in LayoutBody so a
        // navigation between groups changes its mode in place instead of remounting it. Its
        // mode comes from the router's segment tree, never from the pathname, and the group
        // layouts render only their content column.
        const layoutBody = readSource('src/app/layout-body.tsx');
        const appShell = readSource('src/components/AppShell.tsx');

        expect(layoutBody).toContain('<AppShell>{children}</AppShell>');
        expect(appShell).toContain('resolveAppShellMode(useSelectedLayoutSegments(), agent)');
        expect(appShell).not.toContain('usePathname');

        const layouts = listLayouts('src/app/[locale]');
        expect(layouts.length).toBeGreaterThan(10);
        for (const path of [...layouts, 'src/app/[locale]/not-found.tsx', 'src/app/global-not-found.tsx']) {
            const source = readSource(path);
            expect(source, path).not.toContain('components/AppShell.js');
            expect(source, path).not.toContain('components/SideBar/index.js');
            expect(source, path).not.toMatch(/pl-\[(93|101|117|235|289)px\]/);
        }
    });

    it('mounts the browser-only singletons once, above every route group', () => {
        // Route groups keep previous groups alive in a hidden bfcache, so a per-group
        // FireflyWallet would leave duplicate iframes with the same DOM id behind.
        const layoutBody = readSource('src/app/layout-body.tsx');
        const appShell = readSource('src/components/AppShell.tsx');

        expect(layoutBody).toContain('<AppServices />');
        for (const service of ['FireflyWallet', 'IframeBridge', 'NotificationListener', 'FireflyAccountChecker']) {
            expect(appShell).not.toContain(service);
        }
    });

    it('keeps route-specific content fallbacks at the affected leaf segments', () => {
        const loadingBoundaries = [
            'src/app/[locale]/(normal)/(detail)/profile/loading.tsx',
            'src/app/[locale]/(normal)/@sidebar/(override)/token/[exchange]/[[...slug]]/loading.tsx',
        ];

        for (const path of loadingBoundaries) {
            expect(existsSync(resolve(process.cwd(), path))).toBe(true);
        }
    });
});
