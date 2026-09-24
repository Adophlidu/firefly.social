import { POLYMARKET_CLOB_API_ROOT_URL } from '@dimensiondev/constants/static';
import { createFileRoute } from '@tanstack/react-router';

import { createPolymarketProxyHandlers } from '#/helpers/proxyPolymarketRequest.js';

export const Route = createFileRoute('/api/polymarket-clob/$')({
    server: {
        handlers: createPolymarketProxyHandlers(POLYMARKET_CLOB_API_ROOT_URL),
    },
});
