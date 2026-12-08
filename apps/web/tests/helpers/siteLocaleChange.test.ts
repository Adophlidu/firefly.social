import { expect, it } from 'vitest';

import { markSiteLocaleChanged, takeSiteLocaleChanged } from '#/helpers/siteLocaleChange.js';

it('reports a locale change once', () => {
    expect(takeSiteLocaleChanged()).toBe(false);

    markSiteLocaleChanged();
    markSiteLocaleChanged();

    expect(takeSiteLocaleChanged()).toBe(true);
    expect(takeSiteLocaleChanged()).toBe(false);
});
