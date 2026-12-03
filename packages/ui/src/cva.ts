import { cn } from '@dimensiondev/utils/cn';

/** A named axis of class strings, keyed by the variant value (`sm`, `primary`, …). */
export type VariantMaps = Record<string, Record<string, string>>;

/** Props that select a value on each variant axis. `null` skips that axis, including its default. */
export type VariantSelection<V extends VariantMaps> = {
    [K in keyof V]?: keyof V[K] & string extends never ? string | null : (keyof V[K] & string) | null;
};

interface ClassNameProps {
    className?: string;
    class?: string;
}

export type CvaProps<V extends VariantMaps> = VariantSelection<V> & ClassNameProps;

export type VariantProps<T extends (props?: never) => string> = Omit<
    NonNullable<Parameters<T>[0]>,
    'class' | 'className'
>;

/**
 * A small in-repo `class-variance-authority`-style helper: variant tables are data,
 * and the result is merged through `cn()` so later classes (including `className`) win.
 *
 * Pass `null` for a key to skip that axis, including `defaultVariants`. `undefined` / omitted
 * falls back to the default. Empty class strings are ignored.
 *
 * Do not pass `false` into `cn()`; conditions outside the map must use a ternary with `undefined`.
 */
export function cva<const V extends VariantMaps>(
    base?: string,
    config?: {
        variants?: V;
        defaultVariants?: VariantSelection<V>;
        compoundVariants?: Array<VariantSelection<V> & ClassNameProps>;
    },
): (props?: CvaProps<V>) => string {
    const variants = config?.variants;
    const defaults = config?.defaultVariants;
    const compounds = config?.compoundVariants;

    return function className(props?: CvaProps<V>) {
        const selected: Record<string, string | undefined> = {};
        const classes: Array<string | null | undefined> = [base];

        if (variants) {
            for (const key of Object.keys(variants)) {
                const raw = props?.[key] as string | null | undefined;
                const value = raw === null ? undefined : (raw ?? (defaults?.[key] as string | undefined));
                selected[key] = value;
                if (value) {
                    const entry = variants[key][value];
                    if (entry) classes.push(entry);
                }
            }
        }

        if (compounds) {
            for (const compound of compounds) {
                const { class: compoundClass, className: compoundClassName, ...conditions } = compound;
                const matches = Object.entries(conditions).every(([key, expected]) => {
                    if (expected === undefined || expected === null) return true;
                    return selected[key] === expected;
                });
                if (matches) {
                    classes.push(compoundClass, compoundClassName);
                }
            }
        }

        classes.push(props?.className ?? props?.class);
        return cn(...classes);
    };
}
