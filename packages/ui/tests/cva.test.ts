import { describe, expect, it } from 'vitest';

import { cva } from '#/cva.js';

const button = cva('flex rounded-full', {
    variants: {
        size: {
            sm: 'h-8',
            md: 'h-10',
        },
        variant: {
            primary: 'bg-main',
            secondary: 'border',
        },
    },
    defaultVariants: {
        size: 'md',
        variant: 'primary',
    },
    compoundVariants: [{ size: 'sm', variant: 'secondary', class: 'px-2' }],
});

describe('cva', () => {
    it('applies the base, defaults, and className last', () => {
        expect(button()).toBe('flex rounded-full h-10 bg-main');
        expect(button({ className: 'rounded-lg' })).toBe('flex h-10 bg-main rounded-lg');
    });

    it('selects variant tables as data', () => {
        expect(button({ size: 'sm', variant: 'secondary' })).toBe('flex rounded-full h-8 border px-2');
    });

    it('treats null as a skip of that axis, including the default', () => {
        expect(button({ variant: null })).toBe('flex rounded-full h-10');
    });

    it('ignores empty class strings', () => {
        const empty = cva('base', { variants: { tone: { none: '', on: 'bg-main' } } });
        expect(empty({ tone: 'none' })).toBe('base');
        expect(empty({ tone: 'on' })).toBe('base bg-main');
    });
});
