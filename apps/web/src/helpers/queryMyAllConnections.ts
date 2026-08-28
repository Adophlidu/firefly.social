import { getAllConnectionsFormatted } from '#/providers/firefly/endpoint/getAllConnectionsFormatted.js';

export const queryMyAllConnections = {
    queryKey: ['allConnections'],
    queryFn({ signal }: { signal?: AbortSignal } = {}) {
        return getAllConnectionsFormatted(signal);
    },
} as const;
