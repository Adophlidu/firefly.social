import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';

import { SnackbarContent } from '#/Snackbar.js';
import { SnackbarErrorMessage } from '#/SnackbarErrorMessage.js';

describe('SnackbarContent', () => {
    test('wraps long unbreakable tokens inside message and description', () => {
        const longHash = '0x226095688fc0abbf4610090bdaee7b14357d1111111111111111111111111111';
        const html = renderToStaticMarkup(
            createElement(
                SnackbarContent,
                {
                    variant: 'error',
                    description: `Detail ${longHash}`,
                },
                `Failed to place buy order. "${longHash}"`,
            ),
        );

        expect(html).toContain('break-words');
        expect(html).toContain('[overflow-wrap:anywhere]');
        expect(html).toContain(longHash);
    });
});

describe('SnackbarErrorMessage', () => {
    test('wraps long unbreakable tokens inside title and body', () => {
        const longHash = '0x226095688fc0abbf4610090bdaee7b14357d1111111111111111111111111111';
        const html = renderToStaticMarkup(
            createElement(SnackbarErrorMessage, {
                title: 'Failed to place buy order.',
                message: `Timed out waiting for "${longHash}"`,
            }),
        );

        expect(html).toContain('min-w-0');
        expect(html).toContain('break-words');
        expect(html).toContain('[overflow-wrap:anywhere]');
        expect(html).toContain(longHash);
    });
});
