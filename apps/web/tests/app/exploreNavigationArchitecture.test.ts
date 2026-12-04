import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

function readSource(path: string) {
    return readFileSync(resolve(process.cwd(), path), 'utf8');
}

describe('Explore navigation architecture', () => {
    it('keeps Explore out of the parallel subnav route', () => {
        const parallelExploreRoutes = [
            'src/app/[locale]/(normal)/(explore)/@subnav/explore/[explore]/page.tsx',
            'src/app/[locale]/(normal)/(explore)/@subnav/explore/[explore]/loading.tsx',
            'src/app/[locale]/(normal)/(explore)/@subnav/explore/[explore]/[source]/page.tsx',
        ];
        for (const path of parallelExploreRoutes) {
            expect(existsSync(resolve(process.cwd(), path))).toBe(false);
        }

        const exploreLayout = readSource('src/app/[locale]/(normal)/(explore)/layout.tsx');
        expect(exploreLayout).toContain('<ExploreSubnav />');
        // Subnav is a sticky sibling of ContentHeader (not inside it), matching
        // predictions/category so the strip can pin after the mobile header collapses.
        expect(exploreLayout).toMatch(/ContentHeader>[\s\S]*<\/ContentHeader>\s*<div className="sticky/);
        expect(exploreLayout).not.toMatch(/<ContentHeader>[\s\S]*<ExploreSubnav \/>[\s\S]*<\/ContentHeader>/);
    });

    it('prerenders the fixed prediction landing routes from the leaf page', () => {
        const sourcePage = readSource('src/app/[locale]/(normal)/(explore)/explore/[explore]/[source]/page.tsx');
        expect(sourcePage).toContain("const STATIC_PREDICTION_SOURCES = ['trending', 'new'] as const;");
        expect(sourcePage).toContain('return STATIC_PREDICTION_SOURCES.map');
        expect(sourcePage).not.toContain("'use client'");
        expect(sourcePage).not.toContain('use(props.params)');

        const sourceLayout = readSource('src/app/[locale]/(normal)/(explore)/explore/[explore]/[source]/layout.tsx');
        expect(sourceLayout).toContain('export default function Layout');
        expect(sourceLayout).not.toContain('export default async function Layout');
    });

    it('only disables detail prefetching for the dense Explore list', () => {
        expect(readSource('src/components/PredictionList.tsx')).toContain('prefetch={false}');

        const linkOwners = [
            'src/components/BetItem.tsx',
            'src/components/Prediction/Category/PredictionCryptoCell.tsx',
            'src/components/Prediction/Category/PredictionSportsCell.tsx',
            'src/components/Prediction/Sport/SportBetItem.tsx',
        ];
        for (const path of linkOwners) {
            expect(readSource(path)).toContain('prefetch={prefetch}');
        }
    });
});
