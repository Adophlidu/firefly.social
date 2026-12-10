import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import {
    barListItems,
    checklistItems,
    countdownParts,
    countdownTarget,
    seriesTrend,
    sparklinePoints,
} from '#/openui/layoutData.js';
import { OpenUiBlock } from '#/openui/OpenUiBlock.js';

function render(program: string): string {
    return renderToStaticMarkup(createElement(OpenUiBlock, { program, streaming: false, precedingPrograms: [] }));
}

describe('layout data helpers', () => {
    it('keeps finite sparkline points, the last sixty, and needs two', () => {
        expect(sparklinePoints([1, Number.NaN, '2', 3])).toEqual([1, 3]);
        expect(sparklinePoints([1])).toEqual([]);
        expect(sparklinePoints(null)).toEqual([]);
        expect(sparklinePoints(Array.from({ length: 80 }, (_, index) => index))).toHaveLength(60);
    });

    it('reads where a series went', () => {
        expect(seriesTrend([1, 3])).toBe('up');
        expect(seriesTrend([3, 1])).toBe('down');
        expect(seriesTrend([2, 5, 2])).toBe('neutral');
        expect(seriesTrend([])).toBe('neutral');
    });

    it('keeps labelled non-negative BarList rows, at most eight, and none when all are 0', () => {
        expect(
            barListItems([{ label: 'A', value: 2 }, { label: '', value: 1 }, { label: 'B', value: -1 }, null]),
        ).toEqual([{ label: 'A', value: 2 }]);
        expect(barListItems([{ label: 'A', value: 0 }])).toEqual([]);
        expect(barListItems(Array.from({ length: 10 }, (_, index) => ({ label: `r${index}`, value: 1 })))).toHaveLength(
            8,
        );
    });

    it('reads a Countdown time and splits what is left', () => {
        expect(countdownTarget('2026-12-31T00:00:00Z')).toBe(Date.UTC(2026, 11, 31));
        expect(countdownTarget('not a date')).toBeUndefined();
        expect(countdownTarget(null)).toBeUndefined();
        const now = Date.UTC(2026, 0, 1);
        expect(countdownParts(now + ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000, now)).toEqual({
            days: 2,
            hours: 3,
            minutes: 4,
            seconds: 5,
        });
        expect(countdownParts(now - 1000, now)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
    });

    it('keeps trimmed checklist items, at most ten', () => {
        expect(checklistItems([' Back up ', '', 3, 'Enable 2FA'])).toEqual(['Back up', 'Enable 2FA']);
        expect(checklistItems(Array.from({ length: 12 }, () => 'x'))).toHaveLength(10);
    });
});

describe('OpenUI layout data nodes', () => {
    it('draws a sparkline and a before value in a Stat', () => {
        const html = render(
            'root = Box([s])\ns = Stats([a])\na = Stat("TVL", "$1.8M", null, "up", [1, 2, 3], "$1.2M")',
        );
        expect(html).toContain('<svg');
        expect(html).toContain('$1.2M → ');
        expect(html).toContain('text-success');
    });

    it('marks Table status cells and tints the highlighted column', () => {
        const html = render(
            'root = Box([t])\nt = Table(["Feature", "Free", "Pro"], [{cells: [{value: "Alerts"}, {value: "", status: "no"}, {value: "", status: "yes"}]}, {cells: [{value: "API"}, {value: "100/day", status: "partial"}, {value: "", status: "yes"}]}], "Pro")',
        );
        expect(html).toContain('>Yes<');
        expect(html).toContain('>No<');
        expect(html).toContain('>Partly<');
        expect(html.match(/bg-bg/g)?.length).toBe(3);
    });

    it('draws BarList rows against the largest value', () => {
        const html = render(
            'root = Box([b])\nb = BarList([{label: "Binance", value: 40, display: "$40M"}, {label: "OKX", value: 10}])',
        );
        expect(html).toContain('$40M');
        expect(html).toContain('width:100%');
        expect(html).toContain('width:25%');
    });

    it('server-renders a Countdown as its label and moment only, and drops an unreadable time', () => {
        const html = render('root = Box([c])\nc = Countdown("2999-01-01T00:00:00Z", "Unlock")');
        expect(html).toContain('Unlock');
        expect(html).toContain('<time dateTime="2999-01-01T00:00:00.000Z"');
        // The seconds left are only known in the browser: no hydration mismatch.
        expect(html).not.toContain('role="timer"');
        expect(render('root = Box([c, t])\nc = Countdown("soon")\nt = Text("x")')).not.toContain('<time');
    });

    it('renders Checklist items as checkboxes', () => {
        const html = render('root = Box([c])\nc = Checklist(["Back up the seed", "Enable 2FA"])');
        expect(html.match(/type="checkbox"/g)?.length).toBe(2);
        expect(html).toContain('0 of 2 done');
    });

    it('folds a long CopyBlock and keeps a short one open', () => {
        const long = Array.from({ length: 20 }, (_, index) => `line ${index}`).join('\\n');
        expect(render(`root = Box([c])\nc = CopyBlock("${long}", "Config")`)).toContain('Show more');
        const short = render('root = Box([c])\nc = CopyBlock("pnpm install", "Install")');
        expect(short).toContain('pnpm install');
        expect(short).not.toContain('Show more');
    });
});
