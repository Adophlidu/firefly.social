import { Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { parseDiscoverPageUrl } from '#/helpers/parseDiscoverPageUrl.js';

describe('parseDiscoverPageUrl', () => {
    test.each([
        { pathname: '/posts', source: Source.Posts },
        { pathname: '/activities', source: Source.Activities },
        { pathname: '/predictions', source: Source.Prediction },
        { pathname: '/prediction', source: Source.Prediction },
        { pathname: '/world-cup-feed', source: Source.WorldCup },
    ])('resolves $pathname to $source', ({ pathname, source }) => {
        expect(parseDiscoverPageUrl(pathname)).toEqual({ source });
    });

    test.each(['/predictions/category', '/predictions/category/trending', '/prediction/category'])(
        'ignores prediction category path %s',
        (pathname) => {
            expect(parseDiscoverPageUrl(pathname)).toBeNull();
        },
    );

    test('ignores an unrecognized discover segment', () => {
        expect(parseDiscoverPageUrl('/not-a-source')).toBeNull();
    });
});
