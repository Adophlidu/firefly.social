import { QueryClient, defaultShouldDehydrateQuery } from '@tanstack/react-query';
import { describe, expect, test } from 'vitest';

import { shouldDehydrateQuery } from '#/helpers/shouldDehydrateQuery.js';

function createQuery(meta?: Record<string, unknown>) {
    const client = new QueryClient();
    const query = client.getQueryCache().build<unknown, Error, unknown, readonly unknown[]>(client, {
        queryKey: ['feed'],
        queryFn: () => Promise.resolve('feed') as Promise<unknown>,
        meta,
    });
    query.setData('feed');
    return query;
}

describe('shouldDehydrateQuery', () => {
    test('excludes queries whose first page was already serialized as an RSC prop', () => {
        const query = createQuery({ rscSeededByProp: true });

        expect(defaultShouldDehydrateQuery(query)).toBe(true);
        expect(shouldDehydrateQuery(query)).toBe(false);
    });

    test('keeps TanStack Query default dehydration rules for every other query', () => {
        const query = createQuery();

        expect(defaultShouldDehydrateQuery(query)).toBe(true);
        expect(shouldDehydrateQuery(query)).toBe(defaultShouldDehydrateQuery(query));
    });
});
