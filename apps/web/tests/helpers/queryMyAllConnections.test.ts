import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, test, vi } from 'vitest';

vi.mock('#/providers/firefly/endpoint/getAllConnectionsFormatted.js', () => ({
    getAllConnectionsFormatted: vi.fn(async () => ({ connected: [] })),
}));

import { cancelAndRemoveFollowingQueries } from '#/helpers/followingQueryKeys.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import { getPrivyWalletConnectionsQuery } from '#/hooks/usePrivyConnections.js';

describe('queryMyAllConnections', () => {
    test('is dropped when the Firefly account switches, even after the Privy observer subscribes', async () => {
        const client = new QueryClient();
        await client.fetchQuery(queryMyAllConnections);
        const observer = new QueryObserver(client, getPrivyWalletConnectionsQuery());
        const unsubscribe = observer.subscribe(() => {});

        await cancelAndRemoveFollowingQueries(client);

        expect(client.getQueryData(queryMyAllConnections.queryKey)).toBeUndefined();
        unsubscribe();
    });
});
