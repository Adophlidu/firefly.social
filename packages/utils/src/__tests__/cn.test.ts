import { describe, expect, test } from 'vitest';

import { cn } from '../cn';

describe('cn', () => {
    // Every row of the tailwind-merge audit's tables 1.1 (repo theme extensions) and
    // 1.2 (Tailwind v3 utilities that tailwind-merge's v4 defaults misclassify).
    // Each case fails with the stock tailwind-merge config.
    describe('tailwind conflict resolution', () => {
        describe('repo theme extensions (audit table 1.1)', () => {
            test('theme.extend.fontSize names are font sizes, not colors', () => {
                expect(cn('text-medium', 'text-main')).toBe('text-medium text-main');
                expect(cn('text-medium', 'text-lg')).toBe('text-lg');
                expect(cn('text-[15px]', 'text-medium')).toBe('text-medium');
                expect(cn('text-small', 'text-main')).toBe('text-small text-main');
                expect(cn('text-small', 'text-medium')).toBe('text-medium');
                expect(cn('text-[13px]', 'text-small')).toBe('text-small');
                expect(cn('text-micro', 'text-caption')).toBe('text-caption');
                expect(cn('text-[10px]', 'text-micro')).toBe('text-micro');
                expect(cn('text-[11px]', 'text-caption')).toBe('text-caption');
            });

            test('theme.extend.fontWeight.inherit is a font weight, not a family', () => {
                expect(cn('font-inherit', 'font-inter')).toBe('font-inherit font-inter');
                expect(cn('font-bold', 'font-inherit')).toBe('font-inherit');
            });

            test('theme.extend.fontFamily names merge with each other', () => {
                expect(cn('font-bedstead', 'font-inter')).toBe('font-inter');
            });

            test('theme.extend.zIndex names merge with each other and with numeric z', () => {
                expect(cn('z-navbar', 'z-modal')).toBe('z-modal');
                expect(cn('z-1', 'z-navbar')).toBe('z-navbar');
                expect(cn('z-modal', 'z-10')).toBe('z-10');
                expect(cn('z-menu', 'z-banner')).toBe('z-banner');
                expect(cn('z-dropdown', 'z-toast')).toBe('z-toast');
                expect(cn('z-toast', 'z-overlay')).toBe('z-overlay');
                expect(cn('z-overlay', 'z-50')).toBe('z-50');
            });

            test('theme.extend.backgroundImage gradients are images, not colors', () => {
                expect(cn('bg-gradient-radial', 'bg-main')).toBe('bg-gradient-radial bg-main');
                expect(cn('bg-gradient-to-r', 'bg-gradient-radial')).toBe('bg-gradient-radial');
                expect(cn('bg-gradient-conic', 'bg-gradient-to-tl')).toBe('bg-gradient-to-tl');
            });

            test('theme.extend.boxShadow names are shadows, not shadow colors', () => {
                expect(cn('shadow-lg', 'shadow-popover')).toBe('shadow-popover');
                expect(cn('shadow-send', 'shadow-popup3')).toBe('shadow-popup3');
                expect(cn('shadow-popover', 'shadow-none')).toBe('shadow-none');
            });

            test('theme.extend.animation is known', () => {
                expect(cn('animate-price-flash', 'animate-none')).toBe('animate-none');
            });

            test('tailwindcss-safe-area utilities merge with plain spacing', () => {
                expect(cn('pb-safe', 'pb-4')).toBe('pb-4');
                expect(cn('pb-4', 'pb-safe')).toBe('pb-safe');
                expect(cn('pb-safe-offset-2', 'pb-2')).toBe('pb-2');
                expect(cn('pb-safe-or-4', 'pb-2')).toBe('pb-2');
                expect(cn('pt-safe-offset-2', 'pt-safe-or-4')).toBe('pt-safe-or-4');
                expect(cn('m-safe', 'm-2')).toBe('m-2');
                expect(cn('h-screen-safe', 'h-4')).toBe('h-4');
                expect(cn('min-h-screen-safe', 'min-h-0')).toBe('min-h-0');
                expect(cn('max-h-screen-safe', 'max-h-full')).toBe('max-h-full');
                // different sides never merge with each other
                expect(cn('p-safe', 'px-4')).toBe('p-safe px-4');
            });

            test('tailwindcss-animate utilities are known', () => {
                expect(cn('animate-in', 'animate-out')).toBe('animate-out');
                expect(cn('animate-in', 'animate-price-flash')).toBe('animate-price-flash');
            });

            test('custom screens leave variant-scoped classes alone', () => {
                expect(cn('md:text-medium', 'text-main')).toBe('md:text-medium text-main');
                expect(cn('hover:text-medium', 'hover:text-main')).toBe('hover:text-medium hover:text-main');
            });

            test('custom colors still merge through the default color groups', () => {
                expect(cn('text-second', 'text-third')).toBe('text-third');
                expect(cn('bg-farcasterPrimary', 'bg-highlight')).toBe('bg-highlight');
                expect(cn('border-transparent', 'border-second')).toBe('border-second');
            });
        });

        describe('Tailwind v3 utilities the v4 defaults misclassify (audit table 1.2)', () => {
            test('*-opacity-* helpers survive next to their color', () => {
                expect(cn('bg-danger', 'bg-opacity-20')).toBe('bg-danger bg-opacity-20');
                expect(cn('text-danger', 'text-opacity-50')).toBe('text-danger text-opacity-50');
                expect(cn('border', 'border-danger', 'border-opacity-50')).toBe(
                    'border border-danger border-opacity-50',
                );
                expect(cn('ring-danger', 'ring-opacity-20')).toBe('ring-danger ring-opacity-20');
                expect(cn('divide-main', 'divide-opacity-50')).toBe('divide-main divide-opacity-50');
            });

            // Tailwind v3 emits the *Opacity plugins after the colour plugins, so the
            // helper wins the `--tw-*-opacity` cascade whichever order it is written in
            // — it must never be dropped by a colour, and never drop one.
            test('*-opacity-* helpers survive a colour in either order', () => {
                expect(cn('bg-opacity-20', 'bg-main')).toBe('bg-opacity-20 bg-main');
                expect(cn('bg-main', 'bg-opacity-20')).toBe('bg-main bg-opacity-20');
                expect(cn('text-opacity-50', 'text-main')).toBe('text-opacity-50 text-main');
                expect(cn('border-opacity-30', 'border-line')).toBe('border-opacity-30 border-line');
                expect(cn('dark:bg-opacity-[0.08]', 'dark:bg-white')).toBe('dark:bg-opacity-[0.08] dark:bg-white');
                // only the colour itself merges away
                expect(cn('bg-danger bg-opacity-20', 'bg-main')).toBe('bg-opacity-20 bg-main');
            });

            test('bg-gradient-to-* is a background image, not a background color', () => {
                expect(cn('bg-gradient-to-r', 'bg-main')).toBe('bg-gradient-to-r bg-main');
                expect(cn('bg-main', 'bg-gradient-to-r')).toBe('bg-main bg-gradient-to-r');
                expect(cn('bg-gradient-to-b', 'bg-gradient-to-r')).toBe('bg-gradient-to-r');
            });

            test('a bare `outline` is an outline style, not an outline width', () => {
                expect(cn('outline', 'outline-[0.5px]')).toBe('outline outline-[0.5px]');
                expect(cn('outline', 'outline-2')).toBe('outline outline-2');
                expect(cn('outline-dashed', 'outline')).toBe('outline');
            });

            test('flex-grow / flex-shrink are aliases of grow / shrink', () => {
                expect(cn('flex-grow', 'grow-0')).toBe('grow-0');
                expect(cn('grow', 'flex-grow-0')).toBe('flex-grow-0');
                expect(cn('flex-shrink-0', 'shrink')).toBe('shrink');
            });

            test('overflow-ellipsis, max-w-screen-* and decoration-slice|clone are known', () => {
                expect(cn('overflow-ellipsis', 'truncate')).toBe('truncate');
                expect(cn('max-w-screen-md', 'max-w-full')).toBe('max-w-full');
                expect(cn('max-w-screen-sm', 'max-w-screen-lg')).toBe('max-w-screen-lg');
                // `decoration-clone` is box-decoration-break, not a decoration color
                expect(cn('decoration-clone', 'decoration-main')).toBe('decoration-clone decoration-main');
                expect(cn('decoration-slice', 'decoration-clone')).toBe('decoration-clone');
            });

            test('placeholder-<color> is a color group of its own', () => {
                expect(cn('placeholder-main', 'placeholder-danger')).toBe('placeholder-danger');
            });

            test('important classes are a separate modifier', () => {
                expect(cn('!p-4', '!p-2')).toBe('!p-2');
                expect(cn('!bg-warn', 'bg-main')).toBe('!bg-warn bg-main');
                expect(cn('bg-main', '!bg-warn')).toBe('bg-main !bg-warn');
                expect(cn('text-medium', '!text-main')).toBe('text-medium !text-main');
            });
        });

        describe('conditional arguments take part in the merge', () => {
            test('object keys override earlier literals', () => {
                expect(cn('cursor-pointer', { 'cursor-not-allowed': true })).toBe('cursor-not-allowed');
                expect(cn('cursor-pointer', { 'cursor-not-allowed': false })).toBe('cursor-pointer');
            });

            test('a caller className passed last wins over the component base', () => {
                expect(cn('rounded-lg px-5', 'rounded-full')).toBe('px-5 rounded-full');
            });

            test('multi-class object keys merge as a unit', () => {
                expect(
                    cn('grid size-10 place-items-center rounded-lg', {
                        'bg-green-500/10 text-green-500': false,
                        'text-fireflyBrand bg-[#9250ff1a]': true,
                    }),
                ).toBe('grid size-10 place-items-center rounded-lg text-fireflyBrand bg-[#9250ff1a]');
            });

            test('null / undefined / false conditions still drop out', () => {
                expect(cn('p-4', null, undefined, { 'p-2': false })).toBe('p-4');
            });
        });
    });
});
