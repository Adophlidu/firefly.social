'use client';

import { t } from '@lingui/core/macro';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useLocale } from '#/hooks/useLocale.js';
import { getPerpsCategories } from '#/providers/firefly/perps/getPerpsCategories.js';
import { getPerpsTokens } from '#/providers/firefly/perps/getPerpsTokens.js';

export const HOT_CATEGORY = 'hot';

export function usePerpsMarketCategories(hotCoins?: ReadonlySet<string>) {
    const locale = useLocale();
    const categoriesQuery = useQuery({
        queryKey: ['perps', 'categories', locale],
        queryFn: () => getPerpsCategories(locale),
        staleTime: 60 * 60 * 1000,
    });
    const tokensQuery = useQuery({
        queryKey: ['perps', 'category-tokens'],
        queryFn: getPerpsTokens,
        staleTime: 10 * 60 * 1000,
    });

    const categories = useMemo(
        () => [
            { label: t`All`, value: 'all' },
            ...(hotCoins?.size ? [{ label: t`Hot`, value: HOT_CATEGORY }] : []),
            ...(categoriesQuery.data?.length
                ? categoriesQuery.data
                      .filter(({ name }) => name.toLowerCase() !== 'all')
                      .map(({ display_name, name }) => ({ label: display_name, value: name }))
                : []),
        ],
        [categoriesQuery.data, hotCoins?.size],
    );

    const tokenCategories = useMemo(() => {
        const result = new Map<string, string[]>();
        for (const token of tokensQuery.data ?? []) {
            const name = token.name.toLowerCase();
            result.set(name, [...(result.get(name) ?? []), token.category_name]);
        }

        return result;
    }, [tokensQuery.data]);

    return {
        categories,
        tokenCategories,
        isLoading: categoriesQuery.isPending || tokensQuery.isPending,
    };
}
