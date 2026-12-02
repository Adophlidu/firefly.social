import { createElement, Fragment, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { locale } = vi.hoisted(() => ({ locale: { current: 'en' } }));

vi.mock('@lingui/react/macro', () => ({
    Trans: ({ children }: { children?: ReactNode }) => createElement(Fragment, null, children),
    Plural: ({ value, one, other }: { value: number; one: ReactNode; other: ReactNode }) =>
        createElement(Fragment, null, value === 1 ? one : other),
    useLingui: () => ({
        i18n: { locale: locale.current },
        t: (strings: TemplateStringsArray) => strings.join(''),
    }),
}));

import { isolateNode } from '#/openui/isolateNode.js';
import { OpenUiBlock } from '#/openui/OpenUiBlock.js';
import { SilentErrorBoundary } from '#/SilentErrorBoundary.js';

function render(program: string): string {
    return renderToStaticMarkup(createElement(OpenUiBlock, { program, streaming: false, precedingPrograms: [] }));
}

afterEach(() => {
    locale.current = 'en';
});

describe('OpenUI Progress', () => {
    it('is a progressbar named by its label', () => {
        const html = render('root = Box([p])\np = Progress(62.5, "Yes", "success")');
        expect(html).toContain('role="progressbar"');
        expect(html).toContain('aria-valuenow="62.5"');
        expect(html).toContain('aria-valuemin="0"');
        expect(html).toContain('aria-valuemax="100"');
        const labelId = /<span id="([^"]+)"[^>]*>Yes<\/span>/.exec(html)?.[1];
        expect(labelId).toBeTruthy();
        expect(html).toContain(`aria-labelledby="${labelId}"`);
    });

    it('formats the percent for the active locale', () => {
        expect(render('root = Box([p])\np = Progress(62.5, "Yes")')).toContain('>62.5%<');
        locale.current = 'de';
        expect(render('root = Box([p])\np = Progress(62.5, "Yes")')).toContain('62,5');
    });

    it('clamps the value it reports', () => {
        const html = render('root = Box([p])\np = Progress(140, "Over")');
        expect(html).toContain('aria-valuenow="100"');
        expect(html).toContain('width:100%');
    });
});

describe('OpenUI Timeline', () => {
    it('marks the current step and names each state', () => {
        const html = render(
            'root = Box([t])\nt = Timeline([a, b, c])\na = TimelineItem("Connect wallet", null, null, "done")\nb = TimelineItem("Bridge", null, null, "current")\nc = TimelineItem("Swap", null, null, "upcoming")',
        );
        expect(html.match(/aria-current="step"/g)).toHaveLength(1);
        expect(html).toMatch(/aria-current="step"[^>]*>(?:(?!<\/li>).)*Bridge/s);
        expect(html).toContain('<span class="sr-only">Completed</span>');
        expect(html).toContain('<span class="sr-only">Current</span>');
        expect(html).toContain('<span class="sr-only">Upcoming</span>');
    });
});

describe('OpenUI truncated text', () => {
    it('keeps the full Badge label in its title', () => {
        expect(render('root = Box([b])\nb = Badge("High risk", "danger")')).toContain('title="High risk"');
    });

    it('keeps the full Stat label in its title', () => {
        const html = render(
            'root = Box([s])\ns = Stats([a, b])\na = Stat("Fully diluted valuation", "$3.1B")\nb = Stat("Volume", "$12M")',
        );
        expect(html).toContain('title="Fully diluted valuation"');
    });

    it('keeps the full Link label in its title', () => {
        const html = render(
            'root = Box([l])\nl = Link("Trade ETH perpetuals", "https://firefly.social/token/cex/ethereum", "primary")',
        );
        expect(html).toContain('title="Trade ETH perpetuals"');
    });
});

describe('OpenUI Caption tone', () => {
    it('applies tone classes to Caption', () => {
        const html = render(
            'root = Box([a, b, c, d])\na = Caption("Success message", "start", "sm", "success")\nb = Caption("Warning message", "start", "sm", "warning")\nc = Caption("Danger message", "start", "sm", "danger")\nd = Caption("Neutral message", "start", "sm", "neutral")',
        );
        expect(html).toContain('Success message');
        expect(html).toContain('Warning message');
        expect(html).toContain('Danger message');
        expect(html).toContain('Neutral message');
        expect(html).toContain('text-success');
        expect(html).toContain('text-warn');
        expect(html).toContain('text-danger');
    });

    it('defaults to neutral tone without the prop', () => {
        const html = render('root = Box([c])\nc = Caption("Default caption")');
        expect(html).toContain('Default caption');
        expect(html).toContain('text-second');
    });
});

describe('OpenUI Gauge', () => {
    it('places the value inside the dial instead of a fixed margin', () => {
        const html = render('root = Box([r])\nr = Row([a, b, c])\na = Gauge(20)\nb = Gauge(50)\nc = Gauge(80)');
        expect(html).not.toContain('-mt-12');
        expect(html).toContain('>50<');
    });
});

describe('isolateNode', () => {
    function Throwing(): ReactElement {
        throw new Error('bad node');
    }

    it('renders a node behind its own error boundary', () => {
        const element = isolateNode(Throwing)({});
        expect(element.type).toBe(SilentErrorBoundary);
        const child = (element.props as { children: ReactElement }).children;
        expect(child.type).toBe(Throwing);
    });

    it('keeps the rest of the block when nodes are isolated', () => {
        const html = render('root = Box([a, b])\na = Badge("Kept")\nb = Timeline([i])\ni = TimelineItem("Also kept")');
        expect(html).toContain('Kept');
        expect(html).toContain('Also kept');
    });
});
