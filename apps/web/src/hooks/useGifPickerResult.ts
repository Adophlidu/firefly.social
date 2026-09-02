import { EMPTY_LIST } from '@dimensiondev/constants';
import type { GifPickerResult } from '@dimensiondev/ui/gifPickerTypes';
import { useMemo } from 'react';

/** A TanStack infinite query before its first page lands: same shape, no data yet. */
type GifInfiniteQueryLike<T> = Omit<GifPickerResult<T>, 'data'> & Partial<Pick<GifPickerResult<T>, 'data'>>;

/** Narrows a TanStack infinite query down to the props the shared GifPicker reads. */
export function useGifPickerResult<T>({
    data,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetching,
}: GifInfiniteQueryLike<T>): GifPickerResult<T> {
    return useMemo(
        () => ({
            data: data ?? EMPTY_LIST,
            hasNextPage,
            fetchNextPage,
            isFetchingNextPage,
            isFetching,
        }),
        [data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching],
    );
}
