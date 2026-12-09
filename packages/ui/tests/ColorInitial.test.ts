import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';

import { ColorInitial, type ColorInitialImageProps } from '#/ColorInitial.js';
import { teamColorTintStyle } from '#/teamColorStyle.js';

function CustomImage({ src, alt, className }: ColorInitialImageProps) {
    return createElement('img', { src, alt, className, 'data-custom': 'true' });
}

describe('ColorInitial', () => {
    test('renders a dark-mode white backdrop and inset padding without altering light mode', () => {
        const html = renderToStaticMarkup(
            createElement(ColorInitial, {
                label: 'OT2',
                logo: 'https://example.com/ot2.png',
                className: 'size-12 rounded-lg',
            }),
        );

        const classAttr = html.match(/<span class="([^"]+)"/)?.[1]?.split(' ') ?? [];
        expect(classAttr).toContain('dark:bg-white');
        expect(classAttr).toContain('dark:p-1');
        expect(classAttr).not.toContain('bg-white');
        expect(classAttr).not.toContain('p-1');
        expect(html).toContain('src="https://example.com/ot2.png"');
        expect(html).not.toContain('background-color');
    });

    test('skips dark inset padding when logoScale < 1 and layers tintLogoBackground via background-image', () => {
        const html = renderToStaticMarkup(
            createElement(ColorInitial, {
                color: '#1A1A1A',
                label: 'Spirit',
                logo: 'https://example.com/spirit.png',
                logoScale: 0.6,
                tintLogoBackground: true,
                className: 'size-8 rounded-full',
            }),
        );

        expect(html).toContain('dark:bg-white');
        expect(html).not.toContain('dark:p-1');
        expect(html).toContain('background-image:linear-gradient(#1A1A1A15, #1A1A1A15)');
        expect(html).not.toContain('background-color');
    });

    test('uses subtle light fallback fill when tintLogoBackground is enabled without a valid color', () => {
        const html = renderToStaticMarkup(
            createElement(ColorInitial, {
                label: 'Spirit',
                logo: 'https://example.com/spirit.png',
                logoScale: 0.6,
                tintLogoBackground: true,
                className: 'size-8 rounded-full',
            }),
        );

        expect(html).toContain('bg-black/[0.06]');
        expect(html).toContain('dark:bg-white');
    });

    test('renders team color fill without dark logo backdrop when logo is absent', () => {
        const html = renderToStaticMarkup(
            createElement(ColorInitial, {
                color: '#E74C3C',
                label: 'Lakers',
                className: 'size-12 rounded-lg',
            }),
        );

        expect(html).toContain('background-color:#E74C3C');
        expect(html).not.toContain('dark:bg-white');
        expect(html).not.toContain('dark:p-1');
        expect(html).toContain('>L</span>');
    });

    test('supports custom ImageComponent with dark logo backdrop', () => {
        const html = renderToStaticMarkup(
            createElement(ColorInitial, {
                label: '1WIN',
                logo: 'https://example.com/1win.png',
                ImageComponent: CustomImage,
                className: 'size-12 rounded-lg',
            }),
        );

        expect(html).toContain('data-custom="true"');
        expect(html).toContain('dark:bg-white');
        expect(html).toContain('dark:p-1');
    });
});

describe('teamColorTintStyle', () => {
    test('returns a background-image gradient layer for valid hex colors', () => {
        expect(teamColorTintStyle('#E74C3C')).toEqual({
            backgroundImage: 'linear-gradient(#E74C3C15, #E74C3C15)',
        });
    });

    test('falls back when color is invalid', () => {
        expect(teamColorTintStyle('not-a-color', '#f0f0f0')).toEqual({
            backgroundImage: 'linear-gradient(#f0f0f015, #f0f0f015)',
        });
    });
});
