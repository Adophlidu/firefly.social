import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { OpenUiFollowupContext } from '#/openui/followupContext.js';
import { actionChipLabels, sourceTarget, tabItemsOf } from '#/openui/layoutInteractive.js';
import { OpenUiBlock } from '#/openui/OpenUiBlock.js';

function render(program: string, onSendFollowup?: (text: string) => void, streaming = false): string {
    return renderToStaticMarkup(
        createElement(
            OpenUiFollowupContext.Provider,
            { value: onSendFollowup },
            createElement(OpenUiBlock, { program, streaming, precedingPrograms: [] }),
        ),
    );
}

const noop = () => {};

describe('actionChipLabels', () => {
    it('keeps trimmed, unique, short labels, at most four', () => {
        expect(
            actionChipLabels([' Compare SOL ', 'Compare SOL', '', null, 'x'.repeat(61), 'a', 'b', 'c', 'd']),
        ).toEqual(['Compare SOL', 'a', 'b', 'c']);
    });

    it('reads a half-streamed value as no labels', () => {
        expect(actionChipLabels(null)).toEqual([]);
        expect(actionChipLabels('Compare')).toEqual([]);
    });
});

describe('sourceTarget', () => {
    it('accepts an https URL and shows its hostname', () => {
        expect(sourceTarget('https://www.coindesk.com/markets/a')).toEqual({
            href: 'https://www.coindesk.com/markets/a',
            hostname: 'coindesk.com',
        });
    });

    it('refuses anything but https', () => {
        expect(sourceTarget('http://example.com')).toBeUndefined();
        expect(sourceTarget('javascript:alert(1)')).toBeUndefined();
        expect(sourceTarget('/relative')).toBeUndefined();
        expect(sourceTarget(null)).toBeUndefined();
    });
});

describe('tabItemsOf', () => {
    it('keeps labelled TabItems only, at most four', () => {
        const tab = (label: unknown) => ({ type: 'element', typeName: 'TabItem', props: { label, children: [] } });
        const items = tabItemsOf([tab('ETH'), tab(''), { type: 'element', typeName: 'Text' }, tab('Base'), null]);
        expect(items.map((item) => item.label)).toEqual(['ETH', 'Base']);
        expect(tabItemsOf([tab('1'), tab('2'), tab('3'), tab('4'), tab('5')])).toHaveLength(4);
        expect(tabItemsOf(null)).toEqual([]);
    });
});

describe('OpenUI interactive nodes', () => {
    it('renders every tab label and shows only the first panel', () => {
        const html = render(
            'root = Box([t])\nt = Tabs([a, b])\na = TabItem("ETH", [x])\nx = Text("Gas 3 gwei")\nb = TabItem("Base", [y])\ny = Text("Gas 0.01 gwei")',
        );
        expect(html).toContain('>ETH<');
        expect(html).toContain('>Base<');
        expect(html).toMatch(/role="tabpanel" aria-label="ETH"(?![^>]*hidden)/);
        expect(html).toMatch(/role="tabpanel" aria-label="Base" hidden/);
        expect(html).toContain('Gas 0.01 gwei');
    });

    it('renders a Collapsible folded unless asked open', () => {
        const folded = render('root = Box([c])\nc = Collapsible("How we got this", [t])\nt = Text("Step one")');
        expect(folded).toContain('<details');
        expect(folded).not.toContain('<details open');
        expect(folded).toContain('How we got this');
        expect(render('root = Box([c])\nc = Collapsible("Risks", [t], true)\nt = Text("Liquidation")')).toContain(
            '<details open',
        );
    });

    it('draws ActionChips only when there is somewhere to send them', () => {
        const program = 'root = Box([h, a])\nh = Text("Done")\na = ActionChips(["Compare SOL", "Show 30d chart"])';
        expect(render(program, noop)).toContain('Compare SOL');
        expect(render(program)).not.toContain('Compare SOL');
    });

    it('drops a block that is only ActionChips when there is nowhere to send them', () => {
        expect(render('root = Box([a])\na = ActionChips(["Compare SOL"])')).toBe('');
        expect(render('root = Box([a])\na = ActionChips(["Compare SOL"])', noop)).toContain('Compare SOL');
    });

    it('disables ActionChips while the program streams', () => {
        expect(render('root = Box([a])\na = ActionChips(["Compare SOL"])', noop, true)).toContain('disabled');
    });

    it('links https Sources with their hostname and drops the rest', () => {
        const html = render(
            'root = Box([s])\ns = Sources([a, b])\na = Source("ETF flows hit a record", "https://www.coindesk.com/a")\nb = Source("Bad", "javascript:alert(1)")',
        );
        expect(html).toContain('href="https://www.coindesk.com/a"');
        expect(html).toContain('rel="noopener noreferrer nofollow"');
        expect(html).toContain('coindesk.com');
        expect(html).not.toContain('javascript:');
        expect(html).not.toContain('>Bad<');
    });
});
