import { describe, expect, it } from 'vitest';

import { Route } from '#/routes/send.index.js';

/** `/send` only redirects to token selection — the account deep link must survive it. */

interface RedirectOptions {
    to?: string;
    search?: { account?: 'tokens' | 'predictions' | 'perps' };
    replace?: boolean;
}

function runBeforeLoad(search: RedirectOptions['search']): RedirectOptions {
    let thrown: unknown;
    try {
        (Route.options.beforeLoad as (context: { search: unknown }) => unknown)({ search });
    } catch (error) {
        thrown = error;
    }
    expect(thrown).toBeInstanceOf(Response);
    return (thrown as Response & { options: RedirectOptions }).options;
}

describe('/send redirect', () => {
    it('redirects to token selection, keeping the account param', () => {
        expect(runBeforeLoad({ account: 'perps' })).toMatchObject({
            to: '/send/tokens',
            search: { account: 'perps' },
            replace: true,
        });
    });

    it('redirects without an account param too', () => {
        expect(runBeforeLoad(undefined)).toMatchObject({ to: '/send/tokens', replace: true });
    });
});
