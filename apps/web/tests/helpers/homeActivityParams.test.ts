import { ActivitiesPlatform } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    getHomeActivityPlatforms,
    normalizeHomeActivityPlatformSearchParams,
    parseHomeActivityPlatforms,
    setHomeActivityPlatforms,
} from '#/helpers/homeFeedParams.js';

const englishPlatforms = getHomeActivityPlatforms(false);
const chinesePlatforms = getHomeActivityPlatforms(true);

describe('home Activities URL params', () => {
    test('keeps the absent parameter as the existing unfiltered meaning', () => {
        expect(parseHomeActivityPlatforms(undefined, englishPlatforms)).toMatchObject({
            canonicalParams: [],
            selectedValues: [],
            values: [ActivitiesPlatform.Snapshot, ActivitiesPlatform.Paragraph],
        });
    });

    test('keeps an explicit full selection instead of folding it into the unfiltered state', () => {
        const parsed = parseHomeActivityPlatforms(
            [ActivitiesPlatform.Paragraph, ActivitiesPlatform.Snapshot],
            englishPlatforms,
        );

        expect(parsed.canonicalParams).toEqual([ActivitiesPlatform.Snapshot, ActivitiesPlatform.Paragraph]);
        expect(parsed.selectedValues).toEqual([ActivitiesPlatform.Snapshot, ActivitiesPlatform.Paragraph]);
        expect(parsed.isCanonical).toBe(false);
    });

    test('allows Matters only when the route capability includes it', () => {
        expect(parseHomeActivityPlatforms(ActivitiesPlatform.Matters, englishPlatforms).selectedValues).toEqual([]);
        expect(parseHomeActivityPlatforms(ActivitiesPlatform.Matters, chinesePlatforms).selectedValues).toEqual([
            ActivitiesPlatform.Matters,
        ]);
    });

    test('removes invalid and duplicate values while preserving unrelated params', () => {
        const params = new URLSearchParams(
            'view=compact&platform=Paragraph&platform=Mirror&platform=Paragraph&platform=Snapshot',
        );
        const normalized = normalizeHomeActivityPlatformSearchParams(params, englishPlatforms);

        expect(normalized.searchParams.toString()).toBe('view=compact&platform=Snapshot&platform=Paragraph');
    });

    test('writes an explicit full selection and removes only its own parameters', () => {
        const params = setHomeActivityPlatforms(
            new URLSearchParams('source=lens&platform=Matters'),
            englishPlatforms,
            englishPlatforms,
        );

        expect(params.toString()).toBe('source=lens&platform=Snapshot&platform=Paragraph');
    });
});
