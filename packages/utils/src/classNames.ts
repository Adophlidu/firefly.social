import { clsx } from 'clsx';

import { twMerge } from '#/tailwindMerge.js';

/**
 * Combine multiple class names, conditionally including them, and resolve
 * conflicting Tailwind utilities so that the last one wins.
 *
 * The signature is deliberately narrower than `clsx`'s `ClassValue`: arrays and
 * numbers are not accepted, because the previous implementation handled them
 * differently (an array yielded its indexes, a number was dropped) and nothing
 * in the repo passes either.
 *
 * @param classes - Class name strings, or objects whose keys are class names and values the condition to include them.
 * @returns A string containing the merged class names.
 */
export function classNames(...classes: Array<string | null | undefined | Record<string, boolean>>): string {
    return twMerge(clsx(classes));
}
