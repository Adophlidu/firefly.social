import { describe, expect, test } from 'vitest';

import { classNames } from '../classNames';

describe('classNames', () => {
    describe('basic functionality', () => {
        test('should return empty string when no arguments provided', () => {
            expect(classNames()).toBe('');
        });

        test('should handle single string argument', () => {
            expect(classNames('btn')).toBe('btn');
        });

        test('should handle multiple string arguments', () => {
            expect(classNames('btn', 'primary', 'large')).toBe('btn primary large');
        });

        test('should handle single object argument', () => {
            expect(
                classNames({
                    btn: true,
                    primary: false,
                    large: true,
                }),
            ).toBe('btn large');
        });

        test('should handle multiple object arguments', () => {
            expect(classNames({ btn: true, disabled: false }, { primary: true, large: false })).toBe('btn primary');
        });
    });

    describe('null and undefined handling', () => {
        test('should ignore null values', () => {
            expect(classNames('btn', null, 'primary')).toBe('btn primary');
        });

        test('should ignore undefined values', () => {
            expect(classNames('btn', undefined, 'primary')).toBe('btn primary');
        });

        test('should handle all null/undefined arguments', () => {
            expect(classNames(null, undefined, null)).toBe('');
        });
    });

    describe('mixed arguments', () => {
        test('should handle combination of strings, objects, null, and undefined', () => {
            expect(
                classNames('btn', { primary: true, disabled: false }, null, 'large', undefined, { rounded: true }),
            ).toBe('btn primary large rounded');
        });

        test('should maintain order of classes', () => {
            expect(classNames('first', { second: true, third: false, fourth: true }, 'fifth')).toBe(
                'first second fourth fifth',
            );
        });
    });

    describe('edge cases', () => {
        test('should handle empty strings', () => {
            expect(classNames('', 'btn', '')).toBe('btn');
        });

        test('should handle empty object', () => {
            expect(classNames({})).toBe('');
        });

        test('should handle object with all false values', () => {
            expect(
                classNames({
                    btn: false,
                    primary: false,
                    large: false,
                }),
            ).toBe('');
        });

        test('should handle strings with spaces', () => {
            expect(classNames('btn primary', 'large rounded')).toBe('btn primary large rounded');
        });

        test('should handle falsy values in object', () => {
            expect(
                classNames({
                    btn: true,
                    primary: false,
                    large: 0 as unknown as boolean,
                    rounded: '' as unknown as boolean,
                    disabled: null as unknown as boolean,
                    active: undefined as unknown as boolean,
                    visible: 'truthy' as unknown as boolean,
                    count: 42 as unknown as boolean,
                } as Record<string, boolean>),
            ).toBe('btn visible count');
        });
    });

    describe('complex scenarios', () => {
        test('should handle conditional styling pattern', () => {
            const isActive = true;
            const isDisabled = false;
            const size = 'large';

            expect(
                classNames('btn', `btn-${size}`, {
                    'btn-active': isActive,
                    'btn-disabled': isDisabled,
                }),
            ).toBe('btn btn-large btn-active');
        });

        test('should handle component state styling', () => {
            const state = {
                loading: false,
                error: true,
                success: false,
            };

            expect(
                classNames('form-input', {
                    loading: state.loading,
                    error: state.error,
                    success: state.success,
                }),
            ).toBe('form-input error');
        });

        test('should handle responsive classes', () => {
            const breakpoints = {
                sm: true,
                md: false,
                lg: true,
            };

            expect(
                classNames('grid', {
                    'grid-cols-1': breakpoints.sm,
                    'sm:grid-cols-2': breakpoints.md,
                    'lg:grid-cols-3': breakpoints.lg,
                }),
            ).toBe('grid grid-cols-1 lg:grid-cols-3');
        });
    });

    describe('type safety and robustness', () => {
        test('should handle numeric keys in objects', () => {
            expect(
                classNames({
                    'class-1': true,
                    'class-2': false,
                    'class-3': true,
                }),
            ).toBe('class-1 class-3');
        });

        test('should handle special characters in class names', () => {
            expect(
                classNames({
                    btn_primary: true,
                    'btn-large': true,
                    'btn.rounded': false,
                    'btn@media': true,
                }),
            ).toBe('btn_primary btn-large btn@media');
        });
    });

    describe('performance characteristics', () => {
        test('should handle large number of arguments efficiently', () => {
            const args: Array<string | Record<string, boolean>> = [];

            // Add 10 string arguments (reduced for easier testing)
            for (let i = 0; i < 10; i += 1) {
                args.push(`class-${i}`);
            }

            // Add 10 object arguments where even indexes are true
            for (let i = 0; i < 10; i += 1) {
                args.push({ [`obj-class-${i}`]: i % 2 === 0 });
            }

            const result = classNames(...args);
            const classes = result.split(' ');

            // Should include all string classes (10) plus even-indexed object classes (5)
            expect(classes).toHaveLength(15);
            expect(result).toContain('class-0');
            expect(result).toContain('class-9');
            expect(result).toContain('obj-class-0'); // 0 % 2 === 0 → true
            expect(result).toContain('obj-class-2'); // 2 % 2 === 0 → true
            expect(result).toContain('obj-class-8'); // 8 % 2 === 0 → true
            expect(result).not.toContain('obj-class-1'); // 1 % 2 === 0 → false
            expect(result).not.toContain('obj-class-3'); // 3 % 2 === 0 → false
        });

        test('should handle objects with many properties', () => {
            const largeObject: Record<string, boolean> = {};

            for (let i = 0; i < 1000; i += 1) {
                largeObject[`class-${i}`] = i % 3 === 0;
            }

            const result = classNames(largeObject);
            const classes = result.split(' ');

            // Should include only classes where i % 3 === 0
            expect(classes).toContain('class-0');
            expect(classes).toContain('class-3');
            expect(classes).toContain('class-999');
            expect(classes).not.toContain('class-1');
            expect(classes).not.toContain('class-2');
        });
    });

    describe('code coverage validation', () => {
        test('should exercise all code paths', () => {
            // Test all branches and conditions
            const result = classNames(
                null,
                undefined,
                '',
                'valid-string',
                {},
                { 'true-class': true },
                { 'false-class': false },
                { 'multi-true': true, 'multi-false': false, 'multi-true-2': true },
            );

            expect(result).toBe('valid-string true-class multi-true multi-true-2');
        });

        test('should handle all edge case combinations in a single call', () => {
            const dynamicCondition = true;
            const anotherCondition = false;

            const result = classNames(
                'base-class',
                dynamicCondition ? 'conditional-class' : undefined,
                anotherCondition ? 'hidden-class' : undefined,
                {
                    active: dynamicCondition,
                    inactive: !dynamicCondition,
                    disabled: anotherCondition,
                },
                null,
                undefined,
                '',
                ' ',
            );

            expect(result).toBe('base-class conditional-class active');
        });
    });

    // Every row of the tailwind-merge audit's tables 1.1 (repo theme extensions) and
    // 1.2 (Tailwind v3 utilities that tailwind-merge's v4 defaults misclassify).
    // Each case fails with the stock tailwind-merge config.
    describe('tailwind conflict resolution', () => {
        describe('repo theme extensions (audit table 1.1)', () => {
            test('theme.extend.fontSize.medium is a font size, not a color', () => {
                expect(classNames('text-medium', 'text-main')).toBe('text-medium text-main');
                expect(classNames('text-medium', 'text-lg')).toBe('text-lg');
                expect(classNames('text-[15px]', 'text-medium')).toBe('text-medium');
            });

            test('theme.extend.fontWeight.inherit is a font weight, not a family', () => {
                expect(classNames('font-inherit', 'font-inter')).toBe('font-inherit font-inter');
                expect(classNames('font-bold', 'font-inherit')).toBe('font-inherit');
            });

            test('theme.extend.fontFamily names merge with each other', () => {
                expect(classNames('font-bedstead', 'font-inter')).toBe('font-inter');
            });

            test('theme.extend.zIndex names merge with each other and with numeric z', () => {
                expect(classNames('z-navbar', 'z-modal')).toBe('z-modal');
                expect(classNames('z-1', 'z-navbar')).toBe('z-navbar');
                expect(classNames('z-modal', 'z-10')).toBe('z-10');
                expect(classNames('z-menu', 'z-banner')).toBe('z-banner');
            });

            test('theme.extend.backgroundImage gradients are images, not colors', () => {
                expect(classNames('bg-gradient-radial', 'bg-main')).toBe('bg-gradient-radial bg-main');
                expect(classNames('bg-gradient-to-r', 'bg-gradient-radial')).toBe('bg-gradient-radial');
                expect(classNames('bg-gradient-conic', 'bg-gradient-to-tl')).toBe('bg-gradient-to-tl');
            });

            test('theme.extend.boxShadow names are shadows, not shadow colors', () => {
                expect(classNames('shadow-lg', 'shadow-popover')).toBe('shadow-popover');
                expect(classNames('shadow-send', 'shadow-popup3')).toBe('shadow-popup3');
                expect(classNames('shadow-popover', 'shadow-none')).toBe('shadow-none');
            });

            test('theme.extend.animation is known', () => {
                expect(classNames('animate-price-flash', 'animate-none')).toBe('animate-none');
            });

            test('tailwindcss-safe-area utilities merge with plain spacing', () => {
                expect(classNames('pb-safe', 'pb-4')).toBe('pb-4');
                expect(classNames('pb-4', 'pb-safe')).toBe('pb-safe');
                expect(classNames('pb-safe-offset-2', 'pb-2')).toBe('pb-2');
                expect(classNames('pb-safe-or-4', 'pb-2')).toBe('pb-2');
                expect(classNames('pt-safe-offset-2', 'pt-safe-or-4')).toBe('pt-safe-or-4');
                expect(classNames('m-safe', 'm-2')).toBe('m-2');
                expect(classNames('h-screen-safe', 'h-4')).toBe('h-4');
                expect(classNames('min-h-screen-safe', 'min-h-0')).toBe('min-h-0');
                expect(classNames('max-h-screen-safe', 'max-h-full')).toBe('max-h-full');
                // different sides never merge with each other
                expect(classNames('p-safe', 'px-4')).toBe('p-safe px-4');
            });

            test('tailwindcss-animate utilities are known', () => {
                expect(classNames('animate-in', 'animate-out')).toBe('animate-out');
                expect(classNames('animate-in', 'animate-price-flash')).toBe('animate-price-flash');
            });

            test('custom screens leave variant-scoped classes alone', () => {
                expect(classNames('md:text-medium', 'text-main')).toBe('md:text-medium text-main');
                expect(classNames('hover:text-medium', 'hover:text-main')).toBe('hover:text-medium hover:text-main');
            });

            test('custom colors still merge through the default color groups', () => {
                expect(classNames('text-second', 'text-third')).toBe('text-third');
                expect(classNames('bg-farcasterPrimary', 'bg-highlight')).toBe('bg-highlight');
                expect(classNames('border-transparent', 'border-second')).toBe('border-second');
            });
        });

        describe('Tailwind v3 utilities the v4 defaults misclassify (audit table 1.2)', () => {
            test('*-opacity-* helpers survive next to their color', () => {
                expect(classNames('bg-danger', 'bg-opacity-20')).toBe('bg-danger bg-opacity-20');
                expect(classNames('text-danger', 'text-opacity-50')).toBe('text-danger text-opacity-50');
                expect(classNames('border', 'border-danger', 'border-opacity-50')).toBe(
                    'border border-danger border-opacity-50',
                );
                expect(classNames('ring-danger', 'ring-opacity-20')).toBe('ring-danger ring-opacity-20');
                expect(classNames('divide-main', 'divide-opacity-50')).toBe('divide-main divide-opacity-50');
            });

            // Tailwind v3 emits the *Opacity plugins after the colour plugins, so the
            // helper wins the `--tw-*-opacity` cascade whichever order it is written in
            // — it must never be dropped by a colour, and never drop one.
            test('*-opacity-* helpers survive a colour in either order', () => {
                expect(classNames('bg-opacity-20', 'bg-main')).toBe('bg-opacity-20 bg-main');
                expect(classNames('bg-main', 'bg-opacity-20')).toBe('bg-main bg-opacity-20');
                expect(classNames('text-opacity-50', 'text-main')).toBe('text-opacity-50 text-main');
                expect(classNames('border-opacity-30', 'border-line')).toBe('border-opacity-30 border-line');
                expect(classNames('dark:bg-opacity-[0.08]', 'dark:bg-white')).toBe(
                    'dark:bg-opacity-[0.08] dark:bg-white',
                );
                // only the colour itself merges away
                expect(classNames('bg-danger bg-opacity-20', 'bg-main')).toBe('bg-opacity-20 bg-main');
            });

            test('bg-gradient-to-* is a background image, not a background color', () => {
                expect(classNames('bg-gradient-to-r', 'bg-main')).toBe('bg-gradient-to-r bg-main');
                expect(classNames('bg-main', 'bg-gradient-to-r')).toBe('bg-main bg-gradient-to-r');
                expect(classNames('bg-gradient-to-b', 'bg-gradient-to-r')).toBe('bg-gradient-to-r');
            });

            test('a bare `outline` is an outline style, not an outline width', () => {
                expect(classNames('outline', 'outline-[0.5px]')).toBe('outline outline-[0.5px]');
                expect(classNames('outline', 'outline-2')).toBe('outline outline-2');
                expect(classNames('outline-dashed', 'outline')).toBe('outline');
            });

            test('flex-grow / flex-shrink are aliases of grow / shrink', () => {
                expect(classNames('flex-grow', 'grow-0')).toBe('grow-0');
                expect(classNames('grow', 'flex-grow-0')).toBe('flex-grow-0');
                expect(classNames('flex-shrink-0', 'shrink')).toBe('shrink');
            });

            test('overflow-ellipsis, max-w-screen-* and decoration-slice|clone are known', () => {
                expect(classNames('overflow-ellipsis', 'truncate')).toBe('truncate');
                expect(classNames('max-w-screen-md', 'max-w-full')).toBe('max-w-full');
                expect(classNames('max-w-screen-sm', 'max-w-screen-lg')).toBe('max-w-screen-lg');
                // `decoration-clone` is box-decoration-break, not a decoration color
                expect(classNames('decoration-clone', 'decoration-main')).toBe('decoration-clone decoration-main');
                expect(classNames('decoration-slice', 'decoration-clone')).toBe('decoration-clone');
            });

            test('placeholder-<color> is a color group of its own', () => {
                expect(classNames('placeholder-main', 'placeholder-danger')).toBe('placeholder-danger');
            });

            test('important classes are a separate modifier', () => {
                expect(classNames('!p-4', '!p-2')).toBe('!p-2');
                expect(classNames('!bg-warn', 'bg-main')).toBe('!bg-warn bg-main');
                expect(classNames('bg-main', '!bg-warn')).toBe('bg-main !bg-warn');
                expect(classNames('text-medium', '!text-main')).toBe('text-medium !text-main');
            });
        });

        describe('conditional arguments take part in the merge', () => {
            test('object keys override earlier literals', () => {
                expect(classNames('cursor-pointer', { 'cursor-not-allowed': true })).toBe('cursor-not-allowed');
                expect(classNames('cursor-pointer', { 'cursor-not-allowed': false })).toBe('cursor-pointer');
            });

            test('a caller className passed last wins over the component base', () => {
                expect(classNames('rounded-lg px-5', 'rounded-full')).toBe('px-5 rounded-full');
            });

            test('multi-class object keys merge as a unit', () => {
                expect(
                    classNames('grid size-10 place-items-center rounded-lg', {
                        'bg-green-500/10 text-green-500': false,
                        'text-fireflyBrand bg-[#9250ff1a]': true,
                    }),
                ).toBe('grid size-10 place-items-center rounded-lg text-fireflyBrand bg-[#9250ff1a]');
            });

            test('null / undefined / false conditions still drop out', () => {
                expect(classNames('p-4', null, undefined, { 'p-2': false })).toBe('p-4');
            });
        });
    });
});
