import { POLYMARKET_DATA_API_ROOT_URL } from '@dimensiondev/constants/static';
import { createFileRoute } from '@tanstack/react-router';

import { createPolymarketProxyHandlers } from '#/helpers/proxyPolymarketRequest.js';

export const Route = createFileRoute('/api/polymarket-data/$')({
    server: {
        handlers: createPolymarketProxyHandlers(POLYMARKET_DATA_API_ROOT_URL),
    },
});
