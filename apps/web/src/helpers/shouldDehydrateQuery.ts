import { defaultShouldDehydrateQuery } from '@tanstack/react-query';

/**
 * Queries seeded through an explicit RSC prop, and queries holding
 * viewer-scoped (personalized/authenticated) data, must never be written into
 * the streamed React Query payload shared by every viewer of a cached
 * anonymous page. All other queries keep TanStack Query's default dehydration
 * behavior.
 */
export function shouldDehydrateQuery(query: Parameters<typeof defaultShouldDehydrateQuery>[0]): boolean {
    return (
        query.meta?.rscSeededByProp !== true && query.meta?.viewerScoped !== true && defaultShouldDehydrateQuery(query)
    );
}
