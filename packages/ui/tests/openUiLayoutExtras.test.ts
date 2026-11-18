import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { openUiLinkHref } from '#/openui/layoutExtras.js';
import { OpenUiBlock } from '#/openui/OpenUiBlock.js';

function render(program: string): string {
    return renderToStaticMarkup(createElement(OpenUiBlock, { program, streaming: false, precedingPrograms: [] }));
}

describe('openUiLinkHref', () => {
    it('follows recognised firefly.social pages', () => {
        expect(openUiLinkHref('https://firefly.social/token/cex/ethereum')).toBe(
            'https://firefly.social/token/cex/ethereum',
        );
        expect(openUiLinkHref('https://firefly.social/perpetuals/BTC')).toBe('https://firefly.social/perpetuals/BTC');
    });

    it('refuses every other link', () => {
        expect(openUiLinkHref('https://evil.example/?q=secret')).toBeUndefined();
        expect(openUiLinkHref('https://firefly.social.evil.example/token/cex/ethereum')).toBeUndefined();
        expect(openUiLinkHref('https://firefly.social/settings')).toBeUndefined();
        expect(openUiLinkHref('javascript:alert(1)')).toBeUndefined();
    });
});

describe('OpenUI layout extras', () => {
    it('renders a Link to a Firefly page as an anchor', () => {
        const html = render(
            'root = Box([l])\nl = Link("Trade ETH", "https://firefly.social/token/cex/ethereum", "primary")',
        );
        expect(html).toContain('href="https://firefly.social/token/cex/ethereum"');
        expect(html).toContain('Trade ETH');
    });

    it('drops a button to another site, and keeps an inline link as plain text', () => {
        expect(render('root = Box([l])\nl = Link("Claim", "https://evil.example", "primary")')).not.toContain('Claim');
        const inline = render('root = Box([l])\nl = Link("Read more", "https://evil.example")');
        expect(inline).toContain('Read more');
        expect(inline).not.toContain('evil.example');
    });

    it('prints the band a Gauge value falls in', () => {
        const html = render(
            'root = Box([g])\ng = Gauge(62, "Fear & Greed", [{to: 25, label: "Extreme fear", color: "danger"}, {to: 50, label: "Fear", color: "warning"}, {to: 75, label: "Greed", color: "success"}, {to: 100, label: "Extreme greed", color: "success"}])',
        );
        expect(html).toContain('>62<');
        expect(html).toContain('>Greed<');
        expect(html).not.toContain('>Fear<');
    });

    it('clamps a Gauge value outside 0 to 100', () => {
        expect(render('root = Box([g])\ng = Gauge(140)')).toContain('>100<');
    });

    it('renders Timeline steps in order', () => {
        const html = render(
            'root = Box([t])\nt = Timeline([a, b])\na = TimelineItem("Connect wallet", "Step 1", null, "done")\nb = TimelineItem("Bridge", "Step 2", "About 2 minutes", "current")',
        );
        expect(html.indexOf('Connect wallet')).toBeLessThan(html.indexOf('Bridge'));
        expect(html).toContain('About 2 minutes');
    });
});
