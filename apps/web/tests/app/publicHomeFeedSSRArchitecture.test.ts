import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

function readSource(path: string) {
    return readFileSync(resolve(process.cwd(), path), 'utf8');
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
            'src/app/[locale]/(whiteboard)/redirect/login/scan/[session]/[otp]/layout.tsx',
        );

        expect(whiteboardLayout).not.toContain('export const instant = false;');
        expect(scanCallbackLayout).toContain('export const instant = false;');
    });

    it('does not mark Home feed pages as request-time before the cached Seed is ready', () => {
        const homeFeedPages = [
            'src/app/[locale]/(normal)/(home)/(discover)/posts/page.tsx',
            'src/app/[locale]/(normal)/(home)/(discover)/activities/page.tsx',
            'src/app/[locale]/(normal)/(home)/(discover)/predictions/page.tsx',
            'src/app/[locale]/(normal)/(home)/(discover)/world-cup-feed/page.tsx',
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
        const normalLayout = readSource('src/app/[locale]/(normal)/layout.tsx');

        expect(normalLayout).toMatch(
            /<Suspense fallback=\{null\}>\s*<SearchPredictionFilterSidebar \/>\s*<\/Suspense>/,
        );
    });

    it('keeps route-specific content fallbacks at the affected leaf segments', () => {
        const loadingBoundaries = [
            'src/app/[locale]/(normal)/profile/loading.tsx',
            'src/app/[locale]/(normal)/@sidebar/token/[exchange]/[[...slug]]/loading.tsx',
        ];

        for (const path of loadingBoundaries) {
            expect(existsSync(resolve(process.cwd(), path))).toBe(true);
        }
    });
});
