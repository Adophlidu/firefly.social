import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

function readSource(path: string) {
    return readFileSync(resolve(process.cwd(), path), 'utf8');
}

describe('Polymarket event navigation architecture', () => {
    it('keeps the skeleton Suspense boundary above [id] so sibling date switches do not flash a skeleton', () => {
        const eventLayout = readSource('src/app/[locale]/(normal)/(detail)/polymarket/event/layout.tsx');
        const eventPage = readSource('src/app/[locale]/(normal)/(detail)/polymarket/event/[id]/page.tsx');

        expect(eventLayout).toContain('<Suspense fallback={<SportEventDetailSkeleton />}>{children}</Suspense>');
        expect(
            existsSync(resolve(process.cwd(), 'src/app/[locale]/(normal)/(detail)/polymarket/event/[id]/loading.tsx')),
        ).toBe(false);
        expect(eventPage).not.toContain('<Suspense');
        expect(eventPage).toContain('export const instant = false;');
    });

    it('keeps the event sidebar mounted above [id] and preserves previous data across sibling switches', () => {
        const sidebarLayout = readSource('src/app/[locale]/(normal)/@sidebar/(override)/polymarket/event/layout.tsx');
        const sidebarPage = readSource('src/app/[locale]/(normal)/@sidebar/(override)/polymarket/event/[id]/page.tsx');
        const sidebarLoader = readSource('src/components/Prediction/Sport/SportRecommendationsSidebarLoader.tsx');

        expect(sidebarLayout).toContain('<SportRecommendationsSidebarLoader');
        expect(sidebarPage).toContain('return null;');
        expect(sidebarLoader).toContain('placeholderData: keepPreviousData');
    });
});
