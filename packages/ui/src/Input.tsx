import { type ComponentProps, memo } from 'react';

/**
 * The shadcn "field" skin: a bordered, shadowed 36px-tall text field.
 *
 * Exported as a class string rather than applied through a prop so that a consumer which
 * overrides part of it runs the merge with its own tailwind-merge instance -- `classNames()`
 * only concatenates, so passing an override through `className` would leave both the base
 * and the override in the class list and let Tailwind's output order pick the winner.
 */
export const inputFieldClassName =
    'placeholder:text-muted-foreground flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

export type InputProps = ComponentProps<'input'>;

/** A plain `<input>` that only defaults `autoComplete` to `off`; the look is the caller's. */
export const Input = memo<InputProps>(function Input({ autoComplete = 'off', ref, ...props }) {
    return <input autoComplete={autoComplete} {...props} ref={ref} />;
});
