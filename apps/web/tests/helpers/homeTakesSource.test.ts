import { HomeTab, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const flagState = vi.hoisted(() => ({ comments: true }));
vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: flagState }));

import { isHomeTakesSource } from '#/helpers/isSource.js';
import { parseDiscoverPageUrl } from '#/helpers/parseDiscoverPageUrl.js';
import { parseFollowingPageUrl } from '#/helpers/parseFollowingPageUrl.js';
import { resolveHomeUrl } from '#/helpers/resolveHomeUrl.js';

describe('Home Takes source', () => {
    beforeEach(() => {
        flagState.comments = true;
    });

    test('resolves /takes and /following/takes while the comments switch is on', () => {
        expect(isHomeTakesSource(Source.Takes)).toBe(true);
        expect(parseDiscoverPageUrl('/takes')).toEqual({ source: Source.Takes });
        expect(parseFollowingPageUrl('/following/takes')).toEqual({ source: Source.Takes });
    });

    test('builds the tab links', () => {
        expect(resolveHomeUrl(HomeTab.Discover, Source.Takes)).toBe('/takes');
        expect(resolveHomeUrl(HomeTab.Following, Source.Takes)).toBe('/following/takes');
    });

    test('does not exist while the comments switch is off', () => {
        flagState.comments = false;
        expect(isHomeTakesSource(Source.Takes)).toBe(false);
        expect(parseDiscoverPageUrl('/takes')).toBeNull();
        expect(parseFollowingPageUrl('/following/takes')).toBeNull();
    });

    test('is not any other source', () => {
        expect(isHomeTakesSource(Source.Posts)).toBe(false);
    });
});
