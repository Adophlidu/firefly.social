import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { LocalTime } from '#/LocalTime.js';

i18n.load('en', {});
i18n.activate('en');

describe('LocalTime', () => {
    it('keeps the markdown node off the time element', () => {
        const html = renderToStaticMarkup(
            createElement(
                I18nProvider,
                { i18n },
                createElement(
                    LocalTime,
                    {
                        dateTime: '2026-10-12T08:00:00Z',
                        node: { type: 'element', tagName: 'time', properties: {}, children: [] },
                    },
                    '08:00 UTC',
                ),
            ),
        );

        expect(html).toBe('<time dateTime="2026-10-12T08:00:00Z">08:00 UTC</time>');
    });
});
