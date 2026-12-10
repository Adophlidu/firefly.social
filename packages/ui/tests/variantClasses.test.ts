import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { actionButtonClassName, type ActionButtonSize, type ActionButtonVariant } from '#/actionButtonClassName.js';
import { Badge, type BadgeSize, type BadgeTone } from '#/Badge.js';
import { Switch } from '#/Switch.js';

const fixtures = JSON.parse(
    readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'fixtures/variantClasses.json'), 'utf8'),
) as {
    buttons: Record<string, string>;
    badges: Record<string, string>;
    switches: Record<string, { track: string; thumb: string }>;
};

/** Same utilities, regardless of class-string order (size vs. colour). */
function tokens(className: string) {
    return className.split(/\s+/).filter(Boolean).sort();
}

function expectSameClasses(actual: string, expected: string) {
    expect(tokens(actual)).toEqual(tokens(expected));
}

function classOf(html: string) {
    const match = html.match(/class="([^"]*)"/);
    return match ? match[1] : html;
}

function switchClasses(html: string) {
    const classes = [...html.matchAll(/class="([^"]*)"/g)].map((match) => match[1]);
    return { track: classes[0] ?? '', thumb: classes[1] ?? '' };
}

const sizes: ActionButtonSize[] = [
    'sm',
    'md',
    'lg',
    'buy',
    'buyLg',
    'sport',
    'sportChip',
    'compact',
    'pill',
    'nav',
    'outcome',
];
const variants: ActionButtonVariant[] = [
    'primary',
    'secondary',
    'ghost',
    'danger',
    'success',
    'successSoft',
    'dangerSoft',
    'soft',
    'neutral',
    'draw',
];
const badgeSizes: BadgeSize[] = ['sm', 'md', 'circle', 'new', 'percent', 'label'];
const tones: BadgeTone[] = ['neutral', 'highlight', 'success', 'danger', 'warn'];
const badgeVariants = ['soft', 'solid'] as const;

describe('actionButtonClassName class output', () => {
    it('matches the pre-cva classes for every size, variant, and team-colour case', () => {
        const actual: Record<string, string> = {
            defaults: actionButtonClassName(),
            className: actionButtonClassName({ className: 'w-auto flex-none' }),
        };
        for (const size of sizes) {
            for (const variant of variants) {
                actual[`${size}/${variant}`] = actionButtonClassName({ size, variant });
                actual[`${size}/${variant}/color`] = actionButtonClassName({ size, variant, color: '#123456' });
            }
        }
        expect(Object.keys(actual).sort()).toEqual(Object.keys(fixtures.buttons).sort());
        for (const key of Object.keys(actual)) {
            expectSameClasses(actual[key], fixtures.buttons[key]);
        }
    });
});

describe('Badge class output', () => {
    it('matches the pre-cva classes for every size, variant, tone, and team-colour case', () => {
        const actual: Record<string, string> = {
            defaults: classOf(renderToStaticMarkup(createElement(Badge, {}, 'x'))),
            className: classOf(renderToStaticMarkup(createElement(Badge, { className: 'ml-2' }, 'x'))),
        };
        for (const size of badgeSizes) {
            for (const variant of badgeVariants) {
                for (const tone of tones) {
                    actual[`${size}/${variant}/${tone}`] = classOf(
                        renderToStaticMarkup(createElement(Badge, { size, variant, tone }, 'x')),
                    );
                    actual[`${size}/${variant}/${tone}/color`] = classOf(
                        renderToStaticMarkup(createElement(Badge, { size, variant, tone, color: '#abcdef' }, 'x')),
                    );
                }
            }
        }
        expect(Object.keys(actual).sort()).toEqual(Object.keys(fixtures.badges).sort());
        for (const key of Object.keys(actual)) {
            expectSameClasses(actual[key], fixtures.badges[key]);
        }
    });
});

describe('Switch class output', () => {
    it('matches the pre-cva track and thumb classes for every size and tone', () => {
        const switchSizes = ['sm', 'md', 'lg'] as const;
        const switchTones = ['default', 'none'] as const;
        for (const size of switchSizes) {
            for (const tone of switchTones) {
                const actual = switchClasses(
                    renderToStaticMarkup(createElement(Switch, { size, tone, checked: false, onChange() {} })),
                );
                const expected = fixtures.switches[`${size}/${tone}`];
                expectSameClasses(actual.track, expected.track);
                expectSameClasses(actual.thumb, expected.thumb);
            }
        }
    });
});
