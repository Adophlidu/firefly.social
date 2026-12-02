import { createElement, Fragment, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { copyText, iconButtonClicks } = vi.hoisted(() => ({
    copyText: vi.fn<(text: string) => void>(),
    iconButtonClicks: [] as Array<(event: unknown) => void>,
}));

vi.mock('@lingui/react/macro', () => ({
    Trans: ({ children }: { children?: ReactNode }) => createElement(Fragment, null, children),
    Plural: ({ value, one, other }: { value: number; one: ReactNode; other: ReactNode }) =>
        createElement(Fragment, null, value === 1 ? one : other),
    useLingui: () => ({ t: (strings: TemplateStringsArray) => strings.join('') }),
}));
vi.mock('@dimensiondev/hooks/useCopyText', () => ({
    useCopyText: (text: string) => [false, () => copyText(text)] as const,
}));
vi.mock('@dimensiondev/ui/IconButton', () => ({
    IconButton: ({ label, onClick }: { label: string; onClick?: (event: unknown) => void }) => {
        if (onClick) iconButtonClicks.push(onClick);
        return createElement('button', { type: 'button', 'aria-label': label });
    },
}));

import { OpenUiBlock } from '#/openui/OpenUiBlock.js';

function render(program: string): string {
    return renderToStaticMarkup(createElement(OpenUiBlock, { program, streaming: false, precedingPrograms: [] }));
}

beforeEach(() => {
    copyText.mockClear();
    iconButtonClicks.length = 0;
});

describe('OpenUI List', () => {
    it('renders every item with a marker tinted by its tone', () => {
        const html = render(
            'root = Box([l])\nl = List([a, b, c])\na = ListItem("Audited twice", "success")\nb = ListItem("Owner can mint", "danger")\nc = ListItem("Low liquidity")',
        );
        expect(html).toContain('<ul');
        expect(html).toContain('Audited twice');
        expect(html).toContain('Owner can mint');
        expect(html).toContain('Low liquidity');
        expect(html).toContain('bg-success');
        expect(html).toContain('bg-danger');
    });

    it('renders inside a Card', () => {
        const html = render(
            'root = Box([c])\nc = Card([l])\nl = List([a, b, c2])\na = ListItem("One")\nb = ListItem("Two")\nc2 = ListItem("Three")',
        );
        expect(html).toContain('One');
        expect(html).toContain('Three');
    });
});

describe('OpenUI Callout', () => {
    it('renders the title and body on a tinted surface', () => {
        const html = render(
            'root = Box([c])\nc = Callout("This contract is not verified on Etherscan.", "Unverified", "warning")',
        );
        expect(html).toContain('role="note"');
        expect(html).toContain('Unverified');
        expect(html).toContain('This contract is not verified on Etherscan.');
        expect(html).toContain('bg-warn/10');
    });

    it('falls back to the neutral tone for a half-streamed enum', () => {
        const html = render('root = Box([c])\nc = Callout("Data is 2 hours old.", null, "warn")');
        expect(html).toContain('Data is 2 hours old.');
        expect(html).toContain('bg-bg text-second');
        expect(html).not.toContain('bg-warn');
    });
});

describe('OpenUI Table', () => {
    const columns = '["Token", "Price", "24h"]';

    it('renders the header and the rows that fit it', () => {
        const html = render(
            `root = Box([t])\nt = Table(${columns}, [{cells: [{value: "ETH"}, {value: "$3,120"}, {value: "+2.1%", color: "success"}]}, {cells: [{value: "SOL"}, {value: "$142"}, {value: "-0.8%", color: "danger"}]}])`,
        );
        expect(html).toContain('<table');
        expect(html).toContain('>Token<');
        expect(html).toContain('>ETH<');
        expect(html).toContain('>SOL<');
        expect(html).toContain('text-success');
        expect(html).toContain('text-danger');
    });

    it('drops a row whose cell count differs from the columns', () => {
        const html = render(
            `root = Box([t])\nt = Table(${columns}, [{cells: [{value: "ETH"}, {value: "$3,120"}, {value: "+2.1%"}]}, {cells: [{value: "BTC"}, {value: "$97,000"}]}, {cells: [{value: "SOL"}, {value: "$142"}, {value: "-0.8%"}, {value: "extra"}]}])`,
        );
        expect(html).toContain('>ETH<');
        expect(html).not.toContain('BTC');
        expect(html).not.toContain('SOL');
        expect(html).not.toContain('extra');
    });

    it('never renders a node inside a cell', () => {
        const html = render(
            `root = Box([t])\nt = Table(["A", "B"], [{cells: [{value: "ok"}, {value: n}]}])\nn = Callout("Nested callout")`,
        );
        expect(html).not.toContain('Nested callout');
        expect(html).not.toContain('role="note"');
    });

    it('draws nothing with fewer than two columns', () => {
        expect(render('root = Box([t])\nt = Table(["Only"], [{cells: [{value: "x"}]}])')).not.toContain('<table');
    });
});

describe('OpenUI Stack', () => {
    it('draws each share of the sum and prints the values as written', () => {
        const html = render(
            'root = Box([s])\ns = Stack([{label: "Team", value: 20}, {label: "Community", value: 50, color: "success"}, {label: "Treasury", value: 30}])',
        );
        expect(html).toContain('width:20%');
        expect(html).toContain('width:50%');
        expect(html).toContain('width:30%');
        expect(html).toContain('>Community<');
        expect(html).toContain('>50<');
        expect(html).toContain('bg-success');
    });

    it('draws nothing with fewer than two valid segments', () => {
        const html = render('root = Box([s])\ns = Stack([{label: "Team", value: 20}, {label: "Burned", value: -5}])');
        expect(html).not.toContain('Team');
    });

    it('draws nothing when the values sum to 0', () => {
        const html = render('root = Box([s])\ns = Stack([{label: "Team", value: 0}, {label: "Community", value: 0}])');
        expect(html).not.toContain('Team');
    });

    it('may sit in a Row', () => {
        const html = render(
            'root = Box([r])\nr = Row([s, g])\ns = Stack([{label: "Yes", value: 62}, {label: "No", value: 38}])\ng = Range(2900, 3200, 3120, "24h range")',
        );
        expect(html).toContain('>Yes<');
        expect(html).toContain('24h range');
    });
});

describe('OpenUI Range', () => {
    it('places the marker between the two ends', () => {
        const html = render('root = Box([r])\nr = Range(100, 200, 150, "24h range", "USD")');
        expect(html).toContain('left:50%');
        expect(html).toContain('150 USD');
        expect(html).toContain('100 USD');
        expect(html).toContain('200 USD');
    });

    it('clamps the marker into the range', () => {
        expect(render('root = Box([r])\nr = Range(100, 200, 260, "Mark")')).toContain('left:100%');
        expect(render('root = Box([r])\nr = Range(100, 200, 40, "Mark")')).toContain('left:0%');
    });

    it('draws nothing when min is not below max', () => {
        expect(render('root = Box([r])\nr = Range(200, 100, 150, "Inverted")')).not.toContain('Inverted');
        expect(render('root = Box([r])\nr = Range(100, 100, 100, "Flat")')).not.toContain('Flat');
    });

    it('draws nothing when an argument is not a number', () => {
        expect(render('root = Box([r])\nr = Range(100, "high", 150, "Broken")')).not.toContain('Broken');
    });
});

describe('OpenUI KeyValueItem copy', () => {
    const address = '0x6982508145454Ce325dDbE47a25d4ec3d2311933';

    it('offers a button that copies the value without navigating', () => {
        const html = render(
            `root = Box([k])\nk = KeyValue([i])\ni = KeyValueItem("Contract", "${address}", null, true)`,
        );
        expect(html).toContain(address);
        expect(html).toContain('<button type="button" aria-label="Copy"');
        expect(html).not.toContain('<a ');
        expect(html).not.toContain('href=');

        expect(iconButtonClicks).toHaveLength(1);
        iconButtonClicks[0]?.({});
        expect(copyText).toHaveBeenCalledWith(address);
    });

    it('has no button without copy', () => {
        const html = render('root = Box([k])\nk = KeyValue([i])\ni = KeyValueItem("Audit", "Audited by CertiK")');
        expect(html).toContain('Audited by CertiK');
        expect(html).not.toContain('<button');
    });

    it('wraps a value between words instead of mid-word', () => {
        const html = render(`root = Box([k])\nk = KeyValue([i])\ni = KeyValueItem("Contract", "${address}")`);
        expect(html).toContain('[overflow-wrap:anywhere]');
        expect(html).not.toContain('break-all');
    });

    it('displays addresses in short form when shortAddress is true', () => {
        const html = render(
            `root = Box([k])\nk = KeyValue([i])\ni = KeyValueItem("Contract", "${address}", null, true, true)`,
        );
        expect(html).toContain('0x6982…1933');
        expect(html).not.toContain(address);
        expect(html).toContain(`title="${address}"`);
        expect(iconButtonClicks).toHaveLength(1);
        iconButtonClicks[0]?.({});
        expect(copyText).toHaveBeenCalledWith(address);
    });

    it('displays non-address values normally even with shortAddress=true', () => {
        const plainValue = 'Some normal text value';
        const html = render(
            `root = Box([k])\nk = KeyValue([i])\ni = KeyValueItem("Note", "${plainValue}", null, false, true)`,
        );
        expect(html).toContain(plainValue);
        expect(html).not.toContain('…');
    });
});

describe('OpenUI layout blocks', () => {
    it('drop an unreadable node and keep the rest of the block', () => {
        const html = render('root = Box([a, b])\na = Callout("Kept", null, "warning")\nb = List([');
        expect(html).toContain('Kept');
    });

    it('are not cards and do not count toward the card budget', () => {
        const callouts = ['a', 'b', 'c', 'd', 'e'];
        const html = render(
            `root = Box([${callouts.join(', ')}, t, s, r, l])\n${callouts.map((name) => `${name} = Callout("Note ${name}")`).join('\n')}\nt = Table(["A", "B"], [{cells: [{value: "1"}, {value: "2"}]}])\ns = Stack([{label: "X", value: 1}, {label: "Y", value: 2}])\nr = Range(0, 10, 5)\nl = List([i1, i2, i3])\ni1 = ListItem("One")\ni2 = ListItem("Two")\ni3 = ListItem("Three")`,
        );
        for (const name of callouts) expect(html).toContain(`Note ${name}`);
        expect(html).toContain('<table');
        expect(html).toContain('left:50%');
        expect(html).not.toContain('data-openui-card');
    });
});
