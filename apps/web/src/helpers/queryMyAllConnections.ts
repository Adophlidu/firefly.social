import { getAllConnectionsFormatted } from '#/providers/firefly/endpoint/getAllConnectionsFormatted.js';

// The key carries no account identity, so the viewerScoped meta is what drops
// the previous account's connections when the Firefly account switches or logs out.
export const queryMyAllConnections = {
    queryKey: ['allConnections'],
    meta: { viewerScoped: true },
    queryFn() {
        return getAllConnectionsFormatted();
    },
} as const;
