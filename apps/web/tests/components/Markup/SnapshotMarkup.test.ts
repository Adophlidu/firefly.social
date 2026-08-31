/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test } from 'vitest';

import { SnapshotMarkup } from '#/components/Markup/SnapshotMarkup.js';

afterEach(cleanup);

const SNAPSHOT_TABLE = `| Status | Active |
| :---- | :---- |
| **Type** | Social |
| **Discussion Thread** | [Discuss](https://discuss.ens.domains/t/draft) |
`;

describe('SnapshotMarkup', () => {
    test('renders GitHub-flavored markdown tables as HTML tables', () => {
        const { container } = render(createElement(SnapshotMarkup, null, SNAPSHOT_TABLE));

        const table = container.querySelector('table');
        expect(table).toBeTruthy();

        const headers = [...container.querySelectorAll('th')].map((cell) => cell.textContent);
        expect(headers).toEqual(['Status', 'Active']);

        const cells = [...container.querySelectorAll('td')].map((cell) => cell.textContent);
        expect(cells).toEqual(['Type', 'Social', 'Discussion Thread', 'Discuss']);

        const link = container.querySelector('a');
        expect(link?.getAttribute('href')).toBe('https://discuss.ens.domains/t/draft');
        expect(container.querySelector('strong')?.textContent).toBe('Type');
        expect(container.querySelector('p')?.textContent ?? '').not.toContain('| Status |');
    });

    test('still turns single newlines into line breaks outside tables', () => {
        const { container } = render(createElement(SnapshotMarkup, null, 'hello\nworld'));

        expect(container.querySelector('br')).toBeTruthy();
        expect(container.textContent).toContain('hello');
        expect(container.textContent).toContain('world');
    });

    test('renders inline code without the chip Code styles', () => {
        const { container } = render(createElement(SnapshotMarkup, null, 'Use `foo` here'));

        const code = container.querySelector('code');
        expect(code?.textContent).toBe('foo');
        expect(code?.className).not.toContain('bg-gray-300');
        expect(code?.getAttribute('node')).toBeNull();
    });

    test('renders fenced code as a pre block', () => {
        const { container } = render(createElement(SnapshotMarkup, null, '```\nconst x = 1;\n```'));

        expect(container.querySelector('pre')).toBeTruthy();
        expect(container.querySelector('pre code')?.textContent).toContain('const x = 1;');
        expect(container.querySelector('pre code')?.className).not.toContain('bg-gray-300');
    });
});
