import { NextRequest } from 'next/server.js';
import { describe, expect, test } from 'vitest';

import { handlePerpsRoutes } from '#/proxy/handlers/perpsRoutes.js';

describe('perpetuals routes handler', () => {
    test.each([
        ['/perpetuals', '/perpetuals/BTC'],
        ['/perpetuals/', '/perpetuals/BTC'],
        ['/zh-Hans/perpetuals', '/zh-Hans/perpetuals/BTC'],
    ])('redirects %s to the default market', (pathname, destinationPathname) => {
        const response = handlePerpsRoutes(new NextRequest(`https://firefly.social${pathname}?accountTab=positions`));

        expect(response?.status).toBe(308);
        expect(response?.headers.get('location')).toBe(
            `https://firefly.social${destinationPathname}?accountTab=positions`,
        );
    });

    test.each(['/perpetuals/BTC', '/zh-Hans/perpetuals/ETH', '/perpetuals/xyz%3ATSLA'])(
        'allows raw market route %s to continue',
        (pathname) => {
            const response = handlePerpsRoutes(new NextRequest(`https://firefly.social${pathname}`));

            expect(response).toBeUndefined();
        },
    );

    test.each(['/perpetuals/BTC-USDC', '/zh-Hans/perpetuals/ETH-USDC', '/perpetuals/xyz%3ATSLA-USDC'])(
        'returns 404 for legacy market route %s',
        (pathname) => {
            const response = handlePerpsRoutes(new NextRequest(`https://firefly.social${pathname}`));

            expect(response?.status).toBe(404);
        },
    );
});
