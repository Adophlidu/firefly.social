import { describe, expect, it } from 'vitest';

import { startInstance } from '#/start.js';

describe('start instance request middleware', () => {
    it('forwards the request-resolved locale as middleware context', async () => {
        const options = await startInstance.getOptions();
        const middleware = options.requestMiddleware[0];
        const request = new Request('https://firefly.social/wallet-iframe', { headers: { cookie: 'locale=zh-Hans' } });
        let forwarded: unknown;
        const result = await middleware?.options.server?.({
            request,
            pathname: '/wallet-iframe',
            context: {},
            handlerType: 'router',
            next: (nextOptions) => {
                forwarded = nextOptions;
                return {
                    request,
                    pathname: '/wallet-iframe',
                    context: nextOptions?.context ?? {},
                    response: new Response(),
                };
            },
        });
        // The locale reaches route loaders as `serverContext.locale` (see routes/__root.tsx).
        expect(forwarded).toEqual({ context: { locale: 'zh-Hans' } });
        expect(result?.context).toEqual({ locale: 'zh-Hans' });
    });
});
