/// @vitest-environment jsdom

import { createMemoryHistory, createRootRoute, createRoute, createRouter } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';

import { betEventSearchSchema, toBetDepositSearch } from '#/helpers/betEventSearch.js';

function createEventRouter() {
    const root = createRootRoute();
    const event = createRoute({
        getParentRoute: () => root,
        path: '/bet/event/$id',
        validateSearch: betEventSearchSchema,
    });
    return createRouter({
        routeTree: root.addChildren([event]),
        history: createMemoryHistory({ initialEntries: ['/bet/event/market'] }),
    });
}

describe('betEventSearchSchema', () => {
    it('accepts the numbers a path string parses to, which closing a modal produces', async () => {
        const router = createEventRouter();
        await router.load();

        await router.navigate({ to: '/bet/event/market?outcome=0&limitPrice=0.27&source=firefly' } as never);

        expect(router.state.matches.map((match) => match.status)).not.toContain('error');
        expect(router.state.matches.at(-1)?.search).toMatchObject({
            outcome: '0',
            limitPrice: '0.27',
            source: 'firefly',
        });
    });

    it('accepts the strings the host sends', () => {
        expect(betEventSearchSchema.parse({ outcome: '1', side: 'buy' })).toEqual({ outcome: '1', side: 'buy' });
    });

    it('leaves absent values absent', () => {
        expect(betEventSearchSchema.parse({})).toEqual({});
    });
});

describe('toBetDepositSearch', () => {
    const current = { side: 'buy', orderType: 'Limit', outcome: 1, expiration: 'DAY_ET' };

    it('writes everything the form needs to come back as it was', () => {
        expect(toBetDepositSearch({ eventSlug: 'event' }, current, { shares: '10', limitPrice: '0.27' })).toEqual({
            eventSlug: 'event',
            side: 'buy',
            type: 'limit',
            outcome: '1',
            expiration: 'day_et',
            funding: '1',
            shares: '10',
            limitPrice: '0.27',
        });
    });

    it('drops an open modal, and values the URL does not have', () => {
        const search = toBetDepositSearch({ modal: 'deposit-via-crypto', conditionId: undefined }, current, {
            amount: '10',
        });

        expect(search).not.toHaveProperty('modal');
        expect(search).not.toHaveProperty('conditionId');
    });

    it('turns numbers from a parsed URL back into strings', () => {
        expect(toBetDepositSearch({ source: 7 }, current, { amount: '10' }).source).toBe('7');
    });
});
