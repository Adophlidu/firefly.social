import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { hidePendingCite, stripPrivateUseCites } from '#/citations.js';
import { Markdown } from '#/Markdown.js';

i18n.load('en', {});
i18n.activate('en');

const REUTERS = 'https://www.reuters.com/markets/us/fed-holds-rates/';
const CNBC = 'https://www.cnbc.com/2026/12/10/fed.html';

function render(source: string, streaming = false) {
    return renderToStaticMarkup(createElement(I18nProvider, { i18n }, createElement(Markdown, { streaming }, source)));
}

/** The `<a>` tags of the capsules in a rendered document. */
function capsules(html: string): string[] {
    return html.match(/<a [^>]*data-cite=""[^>]*>.*?<\/a>/g) ?? [];
}

describe('paragraph-end citations', () => {
    it('renders the cites of a paragraph as one capsule at its end', () => {
        const html = render(
            `The Fed held rates. [Reuters](${REUTERS} "cite: Fed holds rates steady") Markets expected it. [CNBC](${CNBC} "cite")`,
        );
        const found = capsules(html);

        expect(found).toHaveLength(1);
        expect(found[0]).toContain(`href="${REUTERS}"`);
        expect(found[0]).toContain('>reuters.com<');
        expect(found[0]).toContain('+1');
        expect(found[0]).toContain('aria-label="Fed holds rates steady (reuters.com), CNBC (cnbc.com)"');
        // The capsule closes the paragraph: nothing but the closing tag follows it.
        expect(html).toMatch(/Markets expected it\.<a [^>]*data-cite=""[^>]*>.*?<\/a><\/p>/);
    });

    it('keeps a body link to the same source as a plain link next to the cite', () => {
        const html = render(`See [the statement](${REUTERS}) for details. [Reuters](${REUTERS} "cite")`);

        expect(capsules(html)).toHaveLength(1);
        expect(html).toMatch(new RegExp(`<a [^>]*href="${REUTERS}"[^>]*>the statement</a>`));
    });

    it('never turns body links into capsules', () => {
        const html = render(
            [
                `Read [Reuters](${REUTERS}) and [1](${CNBC} "Some title").`,
                '',
                `Bare ${CNBC} too.`,
                '',
                'Your tx: [view on Etherscan](https://etherscan.io/tx/0xabc)',
            ].join('\n'),
        );

        expect(capsules(html)).toHaveLength(0);
    });

    it('gives each paragraph, list item and table cell its own capsule', () => {
        const html = render(
            [
                `First. [A](https://a.example/x "cite")`,
                '',
                'No source here.',
                '',
                `- Item one [B](https://b.example/y "cite")`,
                `- Item two [C](https://c.example/z "cite")`,
                '',
                '| Claim | Note |',
                '| --- | --- |',
                `| Up 5% [D](https://d.example/w "cite") | ok |`,
            ].join('\n'),
        );

        expect(capsules(html).map((tag) => /href="([^"]+)"/.exec(tag)?.[1])).toEqual([
            'https://a.example/x',
            'https://b.example/y',
            'https://c.example/z',
            'https://d.example/w',
        ]);
    });

    it('leaves code alone', () => {
        const html = render(
            [
                '```md',
                `[A](https://a.example/x "cite")`,
                '```',
                '',
                'Inline `[A](https://a.example/x "cite")` too.',
            ].join('\n'),
        );

        expect(capsules(html)).toHaveLength(0);
        expect(html).toContain('[A](https://a.example/x &quot;cite&quot;)');
    });

    it('drops a cite without an http(s) URL and keeps the paragraph', () => {
        const html = render('Text stays. [X](javascript:alert(1) "cite") [Y](mailto:a@b.c "cite")');

        expect(capsules(html)).toHaveLength(0);
        expect(html).toContain('<p>Text stays.</p>');
        expect(html).not.toContain('javascript:');
    });

    it('dedupes a source cited twice in one paragraph', () => {
        const html = render(`One. [Reuters](${REUTERS} "cite") Two. [Reuters](${REUTERS} "cite")`);
        const found = capsules(html);

        expect(found).toHaveLength(1);
        expect(found[0]).not.toContain('+');
    });

    it('drops private-use cite tokens instead of showing glyphs', () => {
        const html = render('Fine.\uE200cite\uE202turn0search0\uE201 Done');

        expect(html).toContain('<p>Fine. Done</p>');
    });

    it('hides a half-streamed cite until it closes', () => {
        expect(hidePendingCite(`Claim. [Reuters](${REUTERS} "cite: Fed`)).toBe('Claim.');
        expect(hidePendingCite(`Claim. [Reuters](${REUTERS} "cite")`)).toBe(`Claim. [Reuters](${REUTERS} "cite")`);
        expect(hidePendingCite(`Claim. [Reuters](${REUTERS}`)).toBe(`Claim. [Reuters](${REUTERS}`);
        expect(render(`Claim. [Reuters](${REUTERS} "cite: Fed`, true)).toBe(render('Claim.', true));
    });

    it('strips private-use tokens from plain text', () => {
        expect(stripPrivateUseCites('a\uE200cite\uE202x\uE201b\uE202')).toBe('ab');
    });
});
