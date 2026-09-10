import { twMerge } from '@dimensiondev/utils/tailwindMerge';
import { type ClassValue, clsx } from 'clsx';

/**
 * shadcn/ui's `cn`, but on the shared Firefly tailwind-merge config instead of
 * the stock one — tailwind-merge's defaults are written for Tailwind v4 and
 * misclassify this repo's v3 utilities (`bg-opacity-*`, `bg-gradient-to-*`, a
 * bare `outline`, …) as well as its custom theme. Sharing the config keeps
 * apps/wallet and apps/web merging identically.
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
