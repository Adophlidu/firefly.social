import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';

const DM_SEARCH_DEBOUNCE_MS = 300;

export function useDebouncedDmSearch(value: string) {
    return useDebouncedValue(value, DM_SEARCH_DEBOUNCE_MS);
}
